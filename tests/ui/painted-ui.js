// The painted views on the page: when they show, how a new season comes, and what shows without them.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, importInPage, openPage, openWindow, useTestPage } = require("./test-page.js");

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
    // The lake lies over it for a moment, and fades.
    assert.equal(await page.locator(".painted-view:not([hidden], .is-leaving)").count(), 1);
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

  it("comes a moment later when its art or the graphics card failed once", async () => {
    await openWindow({ withPaintedViews: true });
    let fails = 1;
    await page.route(/views\/fjord\/pixel\/mask\.webp/, (route) => {
      const isFile = route.request().resourceType() === "fetch";
      return isFile && fails-- > 0 ? route.abort() : route.continue();
    });
    // The first 2 questions for a context get none, like after the sleep of a laptop.
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      let missing = 2;
      HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
        return kind === "webgl2" && missing-- > 0 ? null : getContext.call(this, kind, ...more);
      };
    });
    await page.goto(
      getServerUrl() + "?season=summer&hour=12&view=fjord&webgl=software&quality=pixel",
    );
    await waitUntilDrawn(true);
    await page.waitForSelector("[data-view=fjord]:not([hidden])", { state: "attached" });
    assert.ok(fails < 0);
  });

  it("loads only the view of the place on the first visit", async () => {
    // Cihanbeyli, on the steppe. Before its land and climate are read, the place could be anything.
    await openWindow({ withPaintedViews: true });
    await page.addInitScript(() => {
      localStorage.setItem("digitalClockPlace", '{"latitude":38.66,"longitude":32.92}');
    });
    const loaded = new Set();
    page.on("request", (request) => {
      const view = /painted\/views\/(\w+)\/pixel\/.*webp/.exec(request.url());
      if (view !== null && request.resourceType() === "fetch") {
        loaded.add(view[1]);
      }
    });
    await page.goto(getServerUrl() + "?hour=12&webgl=software&quality=pixel");
    await page.waitForSelector("[data-view=steppe]:not([hidden])", { state: "attached" });
    assert.deepEqual([...loaded], ["steppe"]);
  });

  it("gives the memory of old views back to the graphics card", async () => {
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel&view=lake", {
      withPaintedViews: true,
    });
    const showView = async (view) => {
      await importInPage("/src/core/test-values.js", 'module.setTestValue("view", value)', view);
      await page.waitForSelector(`[data-view=${view}]:not([hidden])`, { state: "attached" });
    };
    for (const view of ["lake", "fjord", "steppe", "tundra", "valley"]) {
      await showView(view);
    }
    const getViews = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".painted-view")].map(({ dataset }) => dataset.view).sort(),
      );
    assert.deepEqual(await getViews(), ["steppe", "tundra", "valley"]);
    // An old one comes back when it is needed again.
    await showView("lake");
    assert.deepEqual(await getViews(), ["lake", "tundra", "valley"]);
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
