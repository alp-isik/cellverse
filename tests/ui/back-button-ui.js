// The Back and Forward of the browser: they close what is open, go between the scene and the globe, and leave the page.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, importInPage, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const OSLO = {
  name: "Oslo",
  country: "Norway",
  latitude: 59.91,
  longitude: 10.75,
  timezone: "Europe/Oslo",
};
const CAIRO = `{ name: "Cairo", country: "Egypt", latitude: 30.06, longitude: 31.25, timezone: "Africa/Cairo" }`;

const getPage = async () => {
  const isGlobe = await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()");
  const opened = [];
  for (const box of ["menu", "city-search"]) {
    if (await page.isVisible(`#${box}`)) {
      opened.push(box);
    }
  }
  return [isGlobe ? "globe" : "scene", ...opened].join(" ");
};

// The page writes its history a bit later than what shows.
const rest = () => page.waitForTimeout(700);

async function step(way, expected) {
  await page.evaluate((steps) => history.go(steps), way);
  await rest();
  assert.equal(await getPage(), expected);
}

// The page before this one is a plain one of the same server.
async function openAfterAnother(address) {
  await openWindow({ ...PHONE, reducedMotion: "reduce" });
  await page.route(/geocoding-api/, (route) => route.fulfill({ json: { results: [OSLO] } }));
  await page.goto(getServerUrl() + "fonts/jost/OFL.txt");
  await page.goto(getServerUrl() + address);
  await page.waitForSelector("#menu [data-quality][aria-pressed]", { state: "attached" });
}

async function leave() {
  await page.evaluate(() => history.back());
  await page.waitForURL(/OFL\.txt$/, { timeout: 5000 });
}

const press = async (selector) => {
  await page.click(selector);
  await rest();
};

describe("Back and Forward", () => {
  it("close the menu, go from the scene to the globe, and then leave", async () => {
    await openAfterAnother("?city=Oslo&weather=clear");
    await press("#menu-button");
    assert.equal(await getPage(), "scene menu");
    await step(-1, "scene");
    await step(-1, "globe");
    await step(1, "scene");
    await step(1, "scene menu");
    await step(-2, "globe");
    await leave();
  });

  it("add no entry for another scene, nor for a menu that opens again", async () => {
    await openAfterAnother("?globe");
    await press("#globe-button");
    for (let i = 0; i < 3; i++) {
      await press("#menu-button");
      await press('[data-season="winter"]');
      await press("#menu-button");
    }
    await importInPage("/src/ui/city-search.js", `module.pickCity(${CAIRO})`);
    await rest();
    assert.equal(await getPage(), "scene");
    await step(-1, "globe");
    await leave();
  });

  it("close the search, keep the city that shows, and leave from the globe with one step", async () => {
    await openAfterAnother("?globe&city=Oslo");
    await press("#place");
    assert.equal(await getPage(), "globe city-search");
    await step(-1, "globe");
    await press("#place");
    await importInPage("/src/ui/city-search.js", `module.pickCity(${CAIRO})`);
    await rest();
    assert.equal(await getPage(), "globe");
    // Without a city in the address: it is not the one of the link any more.
    assert.doesNotMatch(await page.evaluate(() => location.search), /city/);
    assert.equal(await page.textContent("#place-text"), "Cairo, Egypt");
    await leave();
  });
});
