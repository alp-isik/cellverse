// Opens the clock at a real place, at any moment and in any weather, with a clock that stands still until the tool moves
// it. So 2 runs give the same pictures, also with the graphics card. No request leaves this PC: the city search and the
// weather get a saved answer, and the rest is cut off (see ../test-browser.js).

const { newTestContext } = require("../test-browser.js");

// Runs in the page before the app: the time and the frames of the page follow window.moveClock(ms).
function takeClock(startMs) {
  let pageMs = 0;
  let waiting = [];
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...parts) {
      super(...(parts.length === 0 ? [startMs + pageMs] : parts));
    }
    static now() {
      return startMs + pageMs;
    }
  };
  performance.now = () => pageMs;
  window.requestAnimationFrame = (draw) => waiting.push(draw);
  window.moveClock = (ms) => {
    pageMs += ms;
    const now = waiting;
    waiting = [];
    now.forEach((draw) => draw(pageMs));
  };
}

// place: { name, country, latitude, longitude, population, timezone }. time: an ISO time in UTC. weather: the "current" part of
// an answer of Open-Meteo, or null for a service that does not answer. address: more test values, like "&view=fjord".
async function openWorld(browser, url, { place, time, weather, address = "" }) {
  const context = await newTestContext(browser, {
    viewport: { width: 1536, height: 864 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route("https://geocoding-api.open-meteo.com/**", (route) =>
    route.fulfill({
      json: {
        results: [
          {
            id: 1,
            name: place.name,
            country_code: place.country,
            latitude: place.latitude,
            longitude: place.longitude,
            population: place.population,
            timezone: place.timezone,
            feature_code: "PPL",
          },
        ],
      },
    }),
  );
  await context.route("https://api.open-meteo.com/**", (route) =>
    weather === null ? route.abort() : route.fulfill({ json: { current: weather } }),
  );
  await page.addInitScript(takeClock, new Date(time).getTime());
  await page.goto(`${url}?city=${encodeURIComponent(place.name)}&menu=off&camera=still${address}`);
  // Lets the files of the page come in, and the first change of season end.
  for (let i = 0; i < 160; i++) {
    const isShown = await page.evaluate(() => {
      window.moveClock(100);
      return document.querySelector("canvas.painted-view:not([hidden])") !== null;
    });
    await page.waitForTimeout(isShown ? 10 : 60);
    if (isShown && i > 80) {
      break;
    }
  }
  return { page, errors, close: () => context.close() };
}

module.exports = { openWorld };
