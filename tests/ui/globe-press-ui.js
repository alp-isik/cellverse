// A press on the globe: near the point of a painted city it opens that city, and other land has no postcard yet, and says so.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getServerUrl,
  importInPage,
  openPage,
  openWindow,
  useTestPage,
  waitForDrawing,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESKTOP = { viewport: { width: 1280, height: 800 } };
const REYKJAVIK = [64.15, -21.94];
const KHARTOUM = [15.6, 32.5];
// The cities with 1 painted scene.
const PAINTED = [
  ["Tokyo", [35.69, 139.69], "zojoji"],
  ["Istanbul", [41.01, 28.95], "goldenhorn"],
  ["Paris", [48.85, 2.35], "camoens"],
  ["New York", [40.71, -74.01], "centralpark"],
  ["Sydney", [-33.87, 151.21], "bluespoint"],
];
const NO_POSTCARD = "No postcard from here yet. Search a place for its time and weather.";
// Nothing but water for 500 km around.
const ATLANTIC = [45, -32];

async function openGlobe(options) {
  // The visitor's own clock is in Oslo, and Oslo is in the middle.
  await openPage("?globe&city=Oslo", { ...options, timezoneId: "Europe/Oslo" });
  await page.waitForSelector("html.globe-shown");
  await page.waitForFunction(async () => {
    const { getGlobeSpot } = await import("/src/world/globe/globe.js");
    return getGlobeSpot(59.9, 10.7).toViewer > 0.5;
  });
}

const getSpot = (point) =>
  importInPage("/src/world/globe/globe.js", "return module.getGlobeSpot(...value)", point);
const isGlobe = () =>
  importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()", null);
const waitForPlace = (pattern) =>
  page.waitForFunction(
    (source) => new RegExp(source).test(document.getElementById("place-text").textContent),
    pattern.source,
    { timeout: 5000 },
  );

// The line at the top of the page: "" when there is none.
const getLine = () => page.textContent("#home-message");
const waitForLine = () =>
  page.waitForFunction(
    (text) => document.getElementById("home-message").textContent === text,
    NO_POSTCARD,
    { timeout: 4000 },
  );

const waitForView = (id) =>
  page.waitForSelector(`[data-view=${id}]:not([hidden], .is-leaving)`, { state: "attached" });

// The city search knows one place: here each name is a city at that point.
async function answerSearch([latitude, longitude]) {
  await page.route(/geocoding-api\.open-meteo\.com/, (route) => {
    const name = new URL(route.request().url()).searchParams.get("name");
    const city = { name, country: "Test", latitude, longitude, timezone: "UTC", population: 1000 };
    return route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ results: [city] }),
    });
  });
}

describe("a press on the globe", () => {
  for (const [name, [latitude, longitude], view] of PAINTED) {
    it(`beside ${name} opens its painted scene, and so does its link`, async () => {
      await openWindow({ ...DESKTOP, withPaintedViews: "small" });
      await answerSearch([latitude + 7, longitude]);
      await page.goto(getServerUrl() + "?globe&city=Neighbour&quality=pixel&webgl=software");
      await page.waitForSelector("html.globe-shown");
      await waitForPlace(/^Neighbour/);
      await page.waitForFunction(
        async (point) => {
          const { getGlobeSpot } = await import("/src/world/globe/globe.js");
          return getGlobeSpot(...point).toViewer > 0.7;
        },
        [latitude, longitude],
      );
      await page.waitForTimeout(500);
      const { x, y } = await getSpot([latitude, longitude]);
      await page.mouse.click(x + 5, y + 4);
      await waitForPlace(new RegExp(`${name}, (?!Test)`));
      await waitForView(view);

      await openWindow({ ...DESKTOP, withPaintedViews: "small" });
      await answerSearch([latitude, longitude]);
      const link = `?city=${encodeURIComponent(name)}&near=${latitude},${longitude}&quality=pixel&webgl=software`;
      await page.goto(getServerUrl() + link);
      await waitForPlace(new RegExp(`${name}, Test`));
      await waitForView(view);
    });
  }

  async function openGlobeOver([latitude, longitude], options, name = "Neighbour") {
    await openWindow({ ...options, timezoneId: "Europe/Oslo" });
    await answerSearch([latitude, longitude]);
    await page.goto(getServerUrl() + `?globe&city=${name}`);
    await page.waitForSelector("html.globe-shown");
    await waitForPlace(new RegExp(`^${name}`));
    await page.waitForFunction(
      async (point) => {
        const { getGlobeSpot } = await import("/src/world/globe/globe.js");
        return getGlobeSpot(...point).toViewer > 0.7;
      },
      [latitude, longitude],
    );
    // The globe stands still.
    await page.waitForTimeout(500);
  }

  async function pressAt([latitude, longitude], { hasTouch }) {
    const { x, y } = await getSpot([latitude, longitude]);
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  }

  for (const [device, options] of [
    ["a phone", PHONE],
    ["a desktop", DESKTOP],
  ]) {
    // Big cities, a small town, and the ice of Greenland, and where the ring of the open place is: off the names of the
    // painted cities.
    for (const [name, point, ringLongitude] of [
      ["Moscow", [55.75, 37.62], 26],
      ["Berlin", [52.52, 13.4], 2],
      ["Chicago", [41.85, -87.65], -76],
      ["Khartoum", KHARTOUM, 20],
      ["Reykjavik", REYKJAVIK, -34],
      ["Greenland", [72, -38], -50],
    ]) {
      it(`on ${name} opens nothing, and one line says why, on ${device}`, async () => {
        await openGlobeOver([point[0], ringLongitude], { ...options, reducedMotion: "reduce" });
        for (let i = 0; i < 3; i++) {
          await page.keyboard.press("+");
        }
        await waitForDrawing();
        await pressAt(point, options);
        await waitForLine();
        await page.waitForTimeout(500);
        assert.equal(await isGlobe(), true);
        assert.match(await page.textContent("#place-text"), /^Neighbour/);
      });
    }

    it(`on the ring of a searched place with no painting goes back down into it, on ${device}`, async () => {
      const berlin = [52.52, 13.4];
      await openGlobeOver(berlin, options, "Berlin");
      await pressAt(berlin, options);
      await page.waitForSelector("html:not(.globe-shown)");
      assert.equal(await page.textContent("#place-text"), "Berlin, Test");
      assert.equal(await getLine(), "");
    });
  }

  it("on the name of a city means that city", async () => {
    await openGlobe(DESKTOP);
    const name = await page.locator(".globe-city-name", { hasText: "Istanbul" }).boundingBox();
    await page.mouse.click(name.x + name.width - 6, name.y + name.height / 2);
    await waitForPlace(/^Istanbul, Türkiye$/);
  });

  it("a bit beside the point of a city means that city, for a finger", async () => {
    await openGlobeOver([50, 6], PHONE);
    const { x, y } = await getSpot([48.85, 2.35]);
    await page.touchscreen.tap(x - 3, y + 2);
    await waitForPlace(/^Paris, France$/);
  });

  it("takes its line away with the next press or key, and shows none over the sea", async () => {
    await openGlobe(DESKTOP);
    const land = await getSpot(KHARTOUM);
    await page.mouse.click(land.x, land.y);
    await waitForLine();
    const sea = await getSpot(ATLANTIC);
    await page.mouse.click(sea.x, sea.y);
    await page.waitForTimeout(500);
    assert.equal(await getLine(), "");
    await page.mouse.click(land.x, land.y);
    await waitForLine();
    await page.keyboard.press("Shift");
    assert.equal(await getLine(), "");
    await page.mouse.click(land.x, land.y);
    await waitForLine();
    const { x, y } = await getSpot([48.85, 2.35]);
    await page.mouse.click(x, y);
    await waitForPlace(/^Paris, France$/);
    assert.equal(await getLine(), "");
  });

  it("says its line without the map of the land too", async () => {
    await openWindow({ ...DESKTOP, timezoneId: "Europe/Oslo" });
    await page.route(/\/globe\/world-map\.png/, (route) => route.abort());
    await page.goto(getServerUrl() + "?globe&city=Oslo");
    await page.waitForSelector("html.globe-shown");
    await page.waitForTimeout(1000);
    const { x, y } = await getSpot(KHARTOUM);
    await page.mouse.click(x, y);
    await waitForLine();
  });

  it("stays on the globe for the open sea, a turn of the globe and a long press", async () => {
    await openGlobe(DESKTOP);
    const sea = await getSpot(ATLANTIC);
    await page.mouse.click(sea.x, sea.y);
    await page.waitForTimeout(800);
    const iceland = await getSpot(REYKJAVIK);
    await page.mouse.move(iceland.x, iceland.y);
    await page.mouse.down();
    await page.waitForTimeout(800);
    await page.mouse.up();
    await page.mouse.down();
    await page.mouse.move(iceland.x + 60, iceland.y, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(800);
    assert.equal(await isGlobe(), true);
    assert.equal(await page.textContent("#place-text"), "Oslo, Norway");
  });

  it("only stops a globe that still turns", async () => {
    await openGlobe(DESKTOP);
    const { x, y } = await getSpot(KHARTOUM);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 5 });
    await page.mouse.up();
    // The land of Africa is under the arrow all the way.
    await page.mouse.click(x - 60, y);
    await page.waitForTimeout(800);
    assert.equal(await isGlobe(), true);
  });

  it("only closes the menu or the search when one is open", async () => {
    await openGlobe(DESKTOP);
    const { x, y } = await getSpot(REYKJAVIK);
    for (const [opener, box] of [
      ["#menu-button", "#menu"],
      ["#place", "#city-search"],
    ]) {
      await page.click(opener);
      await page.waitForSelector(box);
      await page.mouse.click(x, y);
      await page.waitForSelector(box, { state: "hidden" });
      await page.waitForTimeout(500);
      assert.equal(await isGlobe(), true);
    }
  });
});
