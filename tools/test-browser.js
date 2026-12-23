// Shared by the screenshot, speed, GIF and icon tools and the UI tests. It starts the clock on the Vite dev
// server with one extra test script on the page, starts Chrome with Playwright, and opens test pages.
// The app is ES modules, and Chrome does not load modules from a file, so the tools need a server.

const path = require("path");
const { chromium } = require("playwright-core");

const PROJECT_DIR = path.resolve(__dirname, "..");

// Starts the dev server. testScriptFile is a module that runs after the app's own modules, for
// example to pick the place. It is added to the page only on this server, not in the app. Without
// it, the page is the app as it is.
// Returns the address of the page and a function that stops the server.
async function startTestServer(testScriptFile) {
  // Vite is an ES module, so a CommonJS file loads it with import().
  const { createServer } = await import("vite");
  const plugins = [];
  if (testScriptFile !== undefined) {
    const testScriptUrl =
      "/" + path.relative(PROJECT_DIR, testScriptFile).split(path.sep).join("/");
    plugins.push({
      name: "add-test-script",
      transformIndexHtml(html) {
        return html.replace(
          "</body>",
          `<script type="module" src="${testScriptUrl}"></script>\n</body>`,
        );
      },
    });
  }
  const server = await createServer({
    root: PROJECT_DIR,
    logLevel: "error",
    // No reload while a test runs, so no watch over the files: with many of them, its start holds up the first page for 25 seconds.
    server: { hmr: false, watch: null },
    plugins,
  });
  await server.listen();
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}

// Starts Chrome without a window. Playwright uses the installed Chrome, or CHROME_PATH when it is set.
// Without the graphics card, Chrome draws the canvas the same way in every run. With it, faded
// parts can differ by a few pixels between runs.
// withGraphicsCard: for the speed of the painted views, which need it. isLikePhone: the card gets its programs through Vulkan,
// like on an Android phone, and not through Direct3D, which needs seconds for them.
function startChrome({ withGraphicsCard = false, isLikePhone = false } = {}) {
  const args = withGraphicsCard ? ["--enable-gpu", "--ignore-gpu-blocklist"] : ["--disable-gpu"];
  if (isLikePhone) {
    args.push("--use-angle=vulkan");
  }
  if (process.env.CHROME_PATH !== undefined) {
    return chromium.launch({ executablePath: process.env.CHROME_PATH, args });
  }
  return chromium.launch({ channel: "chrome", args });
}

// A test page asks no outside host, only the dev server on this PC. The free services have limits
// for each IP: Open-Meteo counts the 10 years of climate of one place as about 261 of the 5,000 calls
// it allows an hour, and the public Overpass servers ask for fair use. A new browser window has an
// empty storage, so each page would ask again, and a test run would use up the limits of the real page
// on this PC. An outside answer would also change from run to run. A test that needs one (the weather,
// a city search) answers it with its own page.route, which comes before this rule. Without them the
// page shows no weather, and takes the climate and the land from the files of the page.
function isOutsideRequest(url) {
  const { protocol, hostname } = new URL(url);
  // A small file that the build put into the code itself.
  if (protocol === "data:") {
    return false;
  }
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") {
    return false;
  }
  return true;
}

// The page writes the time and the units in the style of the browser language (see
// ui/visitor-format.js). A test window uses this one on every PC and on GitHub, so it shows 15:45, °C
// and km/h, unless a test gives its own locale. Not en-GB: the UK gives the wind in mph.
const TEST_LOCALE = "en-IE";

// Opens a new browser window (its own storage) that sends no request to an outside host.
async function newTestContext(browser, options = {}) {
  const locale = options.locale === undefined ? TEST_LOCALE : options.locale;
  const context = await browser.newContext({ ...options, locale });
  await context.route(isOutsideRequest, (route) => route.abort());
  return context;
}

// Opens a page in a new test window.
async function newTestPage(browser, options) {
  const context = await newTestContext(browser, options);
  return context.newPage();
}

module.exports = { startTestServer, startChrome, newTestContext, newTestPage };
