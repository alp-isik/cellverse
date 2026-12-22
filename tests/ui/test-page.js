// Shared by the UI tests: a real Chrome with the clock at noon in winter, and what the tests read from
// it. Run them with npm run test:ui (Node's own test runner, Playwright and the Vite dev server, see
// tools/test-browser.js). Vitest does not run them: jsdom cannot draw or lay out the page.

const { after, afterEach, before, beforeEach } = require("node:test");
const { newTestPage, startTestServer, startChrome } = require("../../tools/test-browser.js");

// The art of the painted views does not load in these tests, so the plain sky shows: the runner of GitHub has no
// graphics card, and there a painted view would take most of its time. painted-ui.js asks for it (withPaintedViews).
const PAINTED_ART = /\/src\/painted\/.*\.(webp|json)/;

// The city of a first visit (DEFAULT_CITY in src/place/start-city.js).
const START_CITY = { name: "Oslo", country: "Norway", timeZone: "Europe/Oslo" };

let server;
let browser;
let page;
let onNewPage;

function getServerUrl() {
  return server.url;
}

// Starts Chrome for a test file, and opens the clock before each test. Each test starts with an empty
// browser storage, so no saved choice is left over. setPage(page) gives the file the
// open page, also after openPage.
function useTestPage(setPage) {
  onNewPage = setPage;

  before(async () => {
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

  beforeEach(async () => {
    await openPage("?season=winter&hour=12");
    await openMenu();
    await waitForWinterDate();
  });

  // A page left open keeps drawing, and slows the tests after it.
  afterEach(async () => {
    await page.context().close();
    page = undefined;
  });
}

function getOpenTab() {
  return page.getAttribute('#menu [role="tab"][aria-selected="true"]', "id");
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

// The view tab lights when the view changes, also from outside the menu, within a few updates of it.
function waitForOpenTab(tabId) {
  return page.waitForFunction(
    (id) => document.querySelector('#menu [role="tab"][aria-selected="true"]').id === id,
    tabId,
    { timeout: 3000 },
  );
}

// When the climate of the place comes in, ?season=winter moves the date to the middle month of its
// winter (see followTestSeason in world-tab.js). The climate can come late on a slow machine, so a
// test that reads or sets the date waits for that move first, and for the status line, which shows the
// new date up to 0.2 seconds later.
function waitForWinterDate() {
  return page.evaluate(async () => {
    const { place } = await import("/src/place/place.js");
    const { getPlaceSeasons } = await import("/src/place/climate.js");
    const { getMiddleMonthOfSeason } = await import("/src/world/sky/sun.js");
    const { getPageTime, toShownTime } = await import("/src/core/time.js");
    const isDateMoved = () =>
      getPlaceSeasons(place.latitude, place.longitude) !== null &&
      toShownTime(getPageTime()).getMonth() === getMiddleMonthOfSeason("winter");
    const isDateInStatus = () => {
      const month = toShownTime(getPageTime()).toLocaleDateString("en-GB", { month: "short" });
      return document.getElementById("menu-date-time").textContent.includes(` ${month} `);
    };
    while (!isDateMoved() || !isDateInStatus()) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  });
}

// Opens an empty page in a new browser window with its own options, like a screen size, less motion or withPaintedViews.
async function openWindow(contextOptions) {
  if (page !== undefined) {
    await page.context().close();
  }
  const { withPaintedViews = false, ...options } = contextOptions ?? {};
  page = await newTestPage(browser, { viewport: { width: 1280, height: 720 }, ...options });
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

module.exports = {
  START_CITY,
  getOpenTab,
  getServerUrl,
  importInPage,
  openMenu,
  openPage,
  openWindow,
  useTestPage,
  waitForMenu,
  waitForOpenTab,
  waitForWinterDate,
};
