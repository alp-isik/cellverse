// Takes 2 pictures of the real page, for index.html and public/404.html: node tools/screenshots/take-link-pictures.js
// public/link/preview.jpg is what a chat or a social network shows for a link to the page (og:image), with the clock, the place
// and the weather on it. public/link/not-found.jpg is the scene behind the words of the page for a wrong address.
// It needs a graphics card.

const path = require("path");
const { newTestPage, startChrome, startTestServer } = require("../test-browser.js");

const OUT_DIR = path.resolve(__dirname, "../../public/link");
const PICTURES = [
  {
    file: "preview.jpg",
    // The size that a link preview asks for.
    size: { width: 1200, height: 630 },
    query: "city=London&view=thames&season=summer&hour=21.2&weather=clear",
  },
  {
    file: "not-found.jpg",
    size: { width: 1600, height: 900 },
    query: "city=London&view=fjord&season=summer&hour=22.6&weather=clear&menu=off",
    // The page for a wrong address has words of its own.
    hidden: "#title",
  },
];

// Saved answers, so the tool asks no live service.
const LONDON = {
  name: "London",
  country: "United Kingdom",
  country_code: "GB",
  admin1: "England",
  latitude: 51.51,
  longitude: -0.13,
  population: 8961989,
  timezone: "Europe/London",
};
const WEATHER = { temperature_2m: 19, weather_code: 0, wind_speed_10m: 8, snow_depth: 0 };
const ANSWERS = {
  "geocoding-api.open-meteo.com": { results: [LONDON] },
  "api.open-meteo.com": { current: WEATHER },
};

// The fine art, the lamps and the title fade in, and the round buttons fade out after 5 quiet seconds.
const ALL_IS_IN = 15000;

async function takePicture(browser, url, { file, size, query, hidden }) {
  const page = await newTestPage(browser, { viewport: size });
  for (const [host, answer] of Object.entries(ANSWERS)) {
    await page.route(
      ({ hostname }) => hostname === host,
      (route) => route.fulfill({ json: answer, headers: { "access-control-allow-origin": "*" } }),
    );
  }
  await page.goto(`${url}?${query}&art=fine`);
  await page.waitForSelector(".painted-view:not([hidden])", { state: "attached" });
  if (hidden !== undefined) {
    await page.addStyleTag({ content: `${hidden} { visibility: hidden; }` });
  }
  await page.waitForTimeout(ALL_IS_IN);
  await page.screenshot({ path: path.join(OUT_DIR, file), type: "jpeg", quality: 85 });
  await page.context().close();
}

async function main() {
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  try {
    for (const picture of PICTURES) {
      await takePicture(browser, server.url, picture);
      console.log(picture.file);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
