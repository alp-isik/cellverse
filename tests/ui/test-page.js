// Shared by the UI tests: a real Chrome with the clock at noon in winter, and what the tests read from
// it. Run them with npm run test:ui (Node's own test runner, Playwright and the Vite dev server, see
// tools/test-browser.js). Vitest does not run them: jsdom cannot draw or lay out the page.

const { after, afterEach, before } = require("node:test");
const { getSceneOrder } = require("../../tools/painted-views.js");
const { newTestPage, startTestServer, startChrome } = require("../../tools/test-browser.js");

// The art of the painted views does not load in these tests, so the plain sky shows: the runner of GitHub has no
// graphics card, and there a painted view would take most of its time. A test asks for them with withPaintedViews.
const PAINTED_ART = /\/src\/painted\/.*\.(webp|json)/;

// The city of a first visit (DEFAULT_CITY in src/place/start-city.js).
const START_CITY = { name: "Oslo", country: "Norway", timeZone: "Europe/Oslo" };

// The scenes of Oslo in the order of the arrows. Empty until the tests of a file start (see useTestPage).
const OSLO_SCENES = [];

let server;
let browser;
let page;
let onNewPage;

function getServerUrl() {
  return server.url;
}

// Starts Chrome for a test file. Each test opens its own page, with an empty browser storage, so no saved choice is left over.
// setPage(page) gives the file the open page.
function useTestPage(setPage) {
  onNewPage = setPage;

  before(async () => {
    OSLO_SCENES.push(...(await getSceneOrder("Oslo")));
    server = await startTestServer();
    browser = await startChrome();
  });

  // When Chrome does not start, before() stops halfway. Close only what started: a server left open
  // keeps the run alive until a CI timeout stops it.
  after(async () => {
    if (browser !== undefined) {
      await browser.close();
    }
    if (server !== undefined) {
      await server.close();
    }
  });

  // A page left open keeps drawing, and slows the tests after it.
  afterEach(async () => {
    await page?.context().close();
    page = undefined;
  });
}

// The menu lights the picked buttons when it starts.
function waitForMenu() {
  return page.waitForSelector("#menu [data-quality][aria-pressed]", { state: "attached" });
}

// Opens the menu with its button. It starts closed, and a press on the picture closes it.
async function openMenu() {
  await waitForMenu();
  if (!(await page.isVisible("#menu"))) {
    await page.click("#menu-button");
  }
  // The menu slides in: only after that, everything in it is in its place.
  await page.evaluate(async () => {
    const slides = document.getElementById("menu").getAnimations();
    await Promise.all(slides.map(({ finished }) => finished));
    // Space would press the button again.
    document.activeElement.blur();
  });
}

// Opens the second page of the menu, with what few people use.
function openMore() {
  return page.click("#menu-more");
}

// When the climate of the place comes in, ?season=winter moves the date to the middle month of its
// winter (see followTestSeason in season-row.js). The climate can come late on a slow machine, so a
// test that reads or sets the date waits for that move first, and for the date in the menu, which shows it
// up to 0.2 seconds later.
function waitForWinterDate() {
  return page.evaluate(async () => {
    const { place } = await import("/src/place/place.js");
    const { getPlaceSeasons } = await import("/src/place/climate.js");
    const { getMiddleMonthOfSeason } = await import("/src/world/sky/sun.js");
    const { getPageTime, toShownTime } = await import("/src/core/time.js");
    const isDateMoved = () =>
      getPlaceSeasons(place.latitude, place.longitude) !== null &&
      toShownTime(getPageTime()).getMonth() === getMiddleMonthOfSeason("winter");
    const isDateInMenu = () => {
      const month = toShownTime(getPageTime()).toLocaleDateString("en-GB", { month: "long" });
      return document.getElementById("menu-date").textContent.endsWith(` ${month}`);
    };
    while (!isDateMoved() || !isDateInMenu()) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  });
}

// In these tests the processor paints, and a whole picture in its fine quality takes it 1 second or more on GitHub. In that time
// the page does nothing else, so its art comes 1 picture per second. Here each picture is only as big as a stamp. All the rest is as for
// a visitor: the files, the programs, the canvases, and what shows when.
function paintSmall() {
  const STAMP = 16;
  const { prototype } = WebGL2RenderingContext;
  const { viewport } = prototype;
  prototype.viewport = function (x, y, width, height) {
    viewport.call(this, x, y, Math.min(width, STAMP), Math.min(height, STAMP));
  };
}

// Opens an empty page in a new browser window with its own options, like a screen size, less motion or withPaintedViews: true
// loads the art, and "small" is for a test that asks which picture shows, and not how it looks (see paintSmall).
async function openWindow(contextOptions) {
  if (page !== undefined) {
    await page.context().close();
  }
  const { withPaintedViews = false, ...options } = contextOptions ?? {};
  page = await newTestPage(browser, { viewport: { width: 1280, height: 720 }, ...options });
  if (withPaintedViews === "small") {
    await page.addInitScript(paintSmall);
  }
  if (!withPaintedViews) {
    await page.route(PAINTED_ART, (route) => {
      // The dev server also gives the addresses of these files as modules, and the app needs those.
      const isFile = route.request().resourceType() === "fetch";
      return isFile ? route.abort() : route.continue();
    });
  }
  onNewPage(page);
}

// The same, and loads the clock with an address like "?season=winter".
async function openPage(address, contextOptions) {
  await openWindow(contextOptions);
  await page.goto(getServerUrl() + address);
}

// The page that most tests of the menu start on: noon in winter, with the menu open.
async function openNoonMenu() {
  await openPage("?season=winter&hour=12");
  await openMenu();
  await waitForWinterDate();
}

// Loads the page again, once its history has what shows. The page writes that up to 0.4 seconds after a press (see ui/back-button.js),
// and a reload in that moment is cut off, or the page loads twice.
async function reloadPage() {
  await page.evaluate(async () => {
    const { isGlobeChosen } = await import("/src/world/globe/globe.js");
    const isWritten = () => {
      const layers = history.state?.layers ?? [];
      const isMenuOpen = !document.getElementById("menu").hidden;
      return layers.includes("scene") !== isGlobeChosen() && layers.includes("menu") === isMenuOpen;
    };
    const endMs = performance.now() + 5000;
    while (!isWritten()) {
      if (performance.now() > endMs) {
        throw new Error("The history did not get what shows.");
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  });
  await page.reload();
}

// Loads a module of the app in the page. The dev server gives the same module the app uses.
function importInPage(file, callback, argument) {
  return page.evaluate(
    async ([modulePath, code, value]) => {
      const module = await import(modulePath);
      return new Function("module", "value", code)(module, value);
    },
    [file, callback, argument],
  );
}

// A big city by the sea with no paintings of its own, and with real mountains and spruces, as in the lake park.
function showVancouver() {
  return importInPage(
    "/src/ui/city-search.js",
    `module.pickCity({ name: "Vancouver", country: "Canada", country_code: "CA", latitude: 49.28,
      longitude: -123.12, population: 600000, timezone: "America/Vancouver" })`,
  );
}

// Waits until the page has surely drawn what changed. A still picture is drawn 30 times a second (see world/frame-rate.js), and
// not in every frame of the screen, so 2 frames can pass without a drawing.
function waitForDrawing() {
  return page.evaluate(async () => {
    const start = performance.now();
    while (performance.now() - start < 1000 / 30) {
      await new Promise(requestAnimationFrame);
    }
    await new Promise(requestAnimationFrame);
  });
}

module.exports = {
  OSLO_SCENES,
  START_CITY,
  getServerUrl,
  importInPage,
  openMenu,
  openMore,
  openNoonMenu,
  openPage,
  openWindow,
  reloadPage,
  showVancouver,
  useTestPage,
  waitForDrawing,
  waitForMenu,
  waitForWinterDate,
};
