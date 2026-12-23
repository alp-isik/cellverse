// The painted views on the page: when they show, how a new season comes, and what shows without them.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getServerUrl,
  importInPage,
  openPage,
  openWindow,
  showVancouver,
  useTestPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

function waitForPaintedView() {
  return page.waitForSelector(".painted-view:not([hidden])", { state: "attached" });
}

// The plain sky shows while there is no painting: #background has a picture in its corner. Over a painted view it is empty.
function isPlainSkyShown() {
  return page.evaluate(() => {
    const canvas = document.getElementById("background");
    return canvas.getContext("2d").getImageData(2, 2, 1, 1).data[3] === 255;
  });
}

async function waitForPlainSky(isWanted) {
  for (let tries = 0; tries < 100; tries++) {
    if ((await isPlainSkyShown()) === isWanted) {
      return;
    }
    await page.waitForTimeout(100);
  }
  throw new Error(isWanted ? "The plain sky did not come." : "The painted view did not come.");
}

// A browser with no WebGL 2 at all.
function takeWebGlAway() {
  return page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
      return kind === "webgl2" ? null : getContext.call(this, kind, ...more);
    };
  });
}

describe("a painted view", () => {
  it("shows the lake park in winter, and the beach in summer", async () => {
    // ?webgl=software lets the processor stand in for the graphics card.
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel", {
      withPaintedViews: "small",
    });
    await showVancouver();
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
    await page.keyboard.press("2");
    await page.waitForSelector("[data-view=beach]:not([hidden])", { state: "attached" });
    // The lake lies over it for a moment, and fades.
    assert.equal(await page.locator(".painted-view:not([hidden], .is-leaving)").count(), 1);
    await page.keyboard.press("3");
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
  });

  it("loads its recordings only when the sound is on", async () => {
    await openPage("?season=autumn&hour=12&webgl=software&quality=pixel", {
      withPaintedViews: "small",
    });
    const loaded = [];
    page.on("request", (request) => {
      if (request.resourceType() === "fetch" && request.url().includes("/recordings/")) {
        loaded.push(request.url());
      }
    });
    await showVancouver();
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
    assert.deepEqual(loaded, []);
    await Promise.all([
      page.waitForResponse((response) => response.url().includes("/recordings/water/")),
      page.click("#sound-button"),
    ]);
  });

  it("is the sky in every season without a graphics card, also in the desert", async () => {
    await openPage("?season=winter&hour=12", { withPaintedViews: true });
    await showVancouver();
    for (const key of ["3", "2"]) {
      await page.keyboard.press(key);
      await page.waitForSelector("[data-view=sky]:not([hidden])", { state: "attached" });
      await waitForPlainSky(false);
      assert.equal(await page.locator(".painted-view").count(), 1);
    }
    assert.equal(await page.isVisible("#no-picture-note"), false);
    await openPage("?season=summer&hour=12&climate=desert", { withPaintedViews: true });
    await page.waitForSelector("[data-view=sky]:not([hidden])", { state: "attached" });
  });

  it("says so in a browser with no WebGL 2, and the clock, the menu and the globe work", async () => {
    const errors = [];
    await openWindow({ withPaintedViews: true });
    page.on("pageerror", (error) => errors.push(error.message));
    await takeWebGlAway();
    await page.goto(getServerUrl() + "?season=winter&hour=12");
    await waitForPlainSky(true);
    await page.waitForSelector("#no-picture-note", { state: "visible", timeout: 15000 });
    assert.match(await page.textContent("#no-picture-note"), /WebGL 2/);
    assert.match(await page.textContent("#clock-text"), /^12:0\d:\d\d$/);
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#day-line"), true);
    assert.equal(await page.isVisible("#scene-row"), false);
    await page.keyboard.press("g");
    await page.waitForSelector("#no-picture-note", { state: "hidden" });
    assert.equal(await page.locator(".painted-view").count(), 0);
    assert.deepEqual(errors, []);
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

  it("leaves the plain sky when its art does not load", async () => {
    const errors = [];
    await openPage("?season=winter&hour=12");
    page.on("pageerror", (error) => errors.push(error.message));
    await waitForPlainSky(true);
    assert.equal(await page.locator(".painted-view").count(), 0);
    assert.deepEqual(errors, []);
  });

  it("comes a moment later when its art or the graphics card failed once", async () => {
    await openWindow({ withPaintedViews: "small" });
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
    await waitForPlainSky(true);
    await page.waitForSelector("[data-view=fjord]:not([hidden])", { state: "attached" });
    assert.ok(fails < 0);
  });

  it("loads only the view of the place on the first visit", async () => {
    // Cihanbeyli, on the steppe. Before its land and climate are read, the place could be anything.
    await openWindow({ withPaintedViews: "small" });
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

  it("gives the graphics card of an old view back", async () => {
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel&view=lake", {
      withPaintedViews: "small",
    });
    const showView = async (view) => {
      await importInPage("/src/core/test-values.js", 'module.setTestValue("view", value)', view);
      await page.waitForSelector(`[data-view=${view}]:not([hidden])`, { state: "attached" });
    };
    const getViews = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".painted-view")].map(({ dataset }) => dataset.view).sort(),
      );
    await showView("lake");
    // The whole paintings share one canvas, and the lake has its own.
    await showView("fjord");
    assert.deepEqual(await getViews(), ["fjord", "lake"]);
    // None of these is beside the lake in the menu: there the lake would get ready again.
    for (const view of ["steppe", "tundra", "savanna", "desert", "highland"]) {
      await showView(view);
    }
    assert.deepEqual(await getViews(), ["highland"]);
    // An old one comes back when it is needed again.
    await showView("lake");
    assert.deepEqual(await getViews(), ["highland", "lake"]);
  });

  it("comes after the flight from the globe", async () => {
    await openPage("?season=winter&hour=12&globe", { withPaintedViews: true });
    await page.waitForFunction(() => document.documentElement.classList.contains("globe-shown"));
    await page.keyboard.press("g");
    await waitForPaintedView();
    await page.waitForFunction(() => !document.documentElement.classList.contains("globe-shown"));
    await waitForPlainSky(false);
  });
});
