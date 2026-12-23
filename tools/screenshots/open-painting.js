// Opens the real page at a city and waits until its painting is whole, for the pictures of a link and of the README. The city
// search and the weather get a saved answer, so no tool asks a live service. It needs a graphics card.

const { newTestPage } = require("../test-browser.js");

// The fine art, the lamps and the title fade in, the name of the scene goes after 8 seconds, and the round buttons fade out after
// 5 quiet ones.
const ALL_IS_IN = 15000;

// city: one result of the city search of Open-Meteo. weather: the "current" part of its weather. query: more values for the address,
// like "view=fjord&hour=12". context: more for the browser window, like deviceScaleFactor.
async function openPainting(browser, url, { size, city, weather, query, context = {} }) {
  const page = await newTestPage(browser, { ...context, viewport: size });
  const answers = {
    "geocoding-api.open-meteo.com": { results: [city] },
    "api.open-meteo.com": { current: weather },
  };
  for (const [host, answer] of Object.entries(answers)) {
    await page.route(
      ({ hostname }) => hostname === host,
      (route) => route.fulfill({ json: answer, headers: { "access-control-allow-origin": "*" } }),
    );
  }
  await page.goto(`${url}?city=${encodeURIComponent(city.name)}&${query}&art=fine`);
  await page.waitForSelector(".painted-view:not([hidden])", { state: "attached" });
  await page.waitForTimeout(ALL_IS_IN);
  return page;
}

module.exports = { openPainting };
