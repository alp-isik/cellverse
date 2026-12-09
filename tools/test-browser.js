// Shared by the screenshot tool and the speed tool. It starts the clock on the Vite dev server with
// one extra test script on the page, and it starts Chrome with Playwright.
// The app is ES modules, and Chrome does not load modules from a file, so the tools need a server.

const path = require("path");
const { chromium } = require("playwright-core");

const PROJECT_DIR = path.resolve(__dirname, "..");

// Starts the dev server. testScriptFile is a module that runs after the app's own modules, for
// example to move the camera. It is added to the page only on this server, not in the app. Without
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
    // No reload while a test runs.
    server: { hmr: false },
    plugins,
  });
  await server.listen();
  return { url: server.resolvedUrls.local[0], close: () => server.close() };
}

// Starts Chrome without a window. Playwright uses the installed Chrome, or CHROME_PATH when it is set.
// Without the graphics card, Chrome draws the canvas the same way in every run. With it, faded
// parts (like the joins) can differ by a few pixels between runs.
function startChrome() {
  const args = ["--disable-gpu"];
  if (process.env.CHROME_PATH !== undefined) {
    return chromium.launch({ executablePath: process.env.CHROME_PATH, args });
  }
  return chromium.launch({ channel: "chrome", args });
}

module.exports = { startTestServer, startChrome };
