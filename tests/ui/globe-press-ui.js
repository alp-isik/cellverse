// A press on the globe beside the cities with a point: it flies to a town or to the land, and a turn of the globe does not.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { importInPage, openPage, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESKTOP = { viewport: { width: 1280, height: 800 } };
const REYKJAVIK = [64.15, -21.94];
const KHARTOUM = [15.55, 32.53];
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

describe("a press on the globe", () => {
  it("flies to the town near a finger, with the clock of that place", async () => {
    await openGlobe(PHONE);
    const { x, y } = await getSpot(KHARTOUM);
    // Beside it, as a finger does. To the east, because Omdurman is the nearest city to the west.
    await page.touchscreen.tap(x + 6, y);
    await waitForPlace(/^Khartoum, Sudan$/);
    assert.equal(await isGlobe(), false);
    const minutes = await importInPage(
      "/src/core/time.js",
      "return module.getShownUtcOffsetMinutes(new Date())",
    );
    assert.equal(minutes, 120);
  });

  it("flies to the land where no town is near, and names it by its coordinates", async () => {
    await openGlobe(DESKTOP);
    await page.mouse.move(640, 400);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("+");
    }
    await page.waitForTimeout(1500);
    // The ice of Greenland.
    const { x, y } = await getSpot([72, -38]);
    await page.mouse.click(x, y);
    await waitForPlace(/^7[12]\.\d\d° N, 3[789]\.\d\d° W$/);
    assert.equal(await isGlobe(), false);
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
