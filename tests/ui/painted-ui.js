// The painted views on the page: when they show, how a new season comes, and what shows without them.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { importInPage, openPage, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

function waitForPaintedView() {
  return page.waitForSelector(".painted-view:not([hidden])", { state: "attached" });
}

// The scene that shows is a drawn one: #background has a picture in its corner. Over a painted view it is empty.
function isDrawnSceneShown() {
  return page.evaluate(() => {
    const canvas = document.getElementById("background");
    return canvas.getContext("2d").getImageData(2, 2, 1, 1).data[3] === 255;
  });
}

async function waitUntilDrawn(isDrawn) {
  for (let tries = 0; tries < 100; tries++) {
    if ((await isDrawnSceneShown()) === isDrawn) {
      return;
    }
    await page.waitForTimeout(100);
  }
  throw new Error(isDrawn ? "The drawn scene did not come." : "The painted view did not come.");
}

describe("a painted view", () => {
  it("shows the lake park in winter, and the beach in summer", async () => {
    // Oslo is a big city by the sea. ?webgl=software lets the processor stand in for the graphics card.
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel", {
      withPaintedViews: true,
    });
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
    await page.keyboard.press("2");
    await page.waitForSelector("[data-view=beach]:not([hidden])", { state: "attached" });
    assert.equal(await page.locator(".painted-view:not([hidden])").count(), 1);
    await page.keyboard.press("3");
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
  });

  it("shows the drawn beach in summer without a graphics card", async () => {
    await openPage("?season=winter&hour=12", { withPaintedViews: true });
    await waitForPaintedView();
    await waitUntilDrawn(false);
    await page.keyboard.press("2");
    await waitUntilDrawn(true);
    await page.keyboard.press("3");
    await waitUntilDrawn(false);
  });

  it("keeps the desert drawn", async () => {
    await openPage("?season=summer&hour=12&climate=desert", { withPaintedViews: true });
    await waitUntilDrawn(true);
  });

  it("keeps the camera still when the season changes", async () => {
    await openPage("?season=winter&hour=12", { withPaintedViews: true });
    await waitForPaintedView();
    await page.keyboard.press("3");
    await page.waitForTimeout(300);
    const position = await importInPage("/src/world/camera.js", "return module.camera.position");
    assert.ok(Number.isInteger(position), `the camera is at ${position}`);
  });

  it("covers the window on an upright phone, with the title on it", async () => {
    await openPage("?season=winter&hour=12", {
      withPaintedViews: true,
      viewport: { width: 390, height: 844 },
    });
    await waitForPaintedView();
    const box = await page.locator(".painted-view").boundingBox();
    assert.deepEqual(box, { x: 0, y: 0, width: 390, height: 844 });
    assert.equal(await page.isVisible("#place"), true);
  });

  it("leaves the drawn scene when its art does not load", async () => {
    const errors = [];
    await openPage("?season=winter&hour=12");
    page.on("pageerror", (error) => errors.push(error.message));
    await waitUntilDrawn(true);
    assert.equal(await page.locator(".painted-view").count(), 0);
    assert.deepEqual(errors, []);
  });

  it("comes after the flight from the globe", async () => {
    await openPage("?season=winter&hour=12&globe", { withPaintedViews: true });
    await page.waitForFunction(() => document.documentElement.classList.contains("globe-shown"));
    await page.keyboard.press("g");
    await waitForPaintedView();
    await page.waitForFunction(() => !document.documentElement.classList.contains("globe-shown"));
    await waitUntilDrawn(false);
  });
});
