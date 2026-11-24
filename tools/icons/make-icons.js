// Makes the app icons from the scene: a square of the winter night with the cottage, the Christmas
// tree and the northern lights, without the clock text.
//   node tools/icons/make-icons.js
// It uses the frozen test page of the screenshot tool, so the icons are the same in every run.
// The icons go to public/icons/. Vite copies public/ next to the built page.

const path = require("path");
const { startTestServer, startChrome } = require("../test-browser.js");

const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");
const ICONS_DIR = path.join(__dirname, "..", "..", "public", "icons");
// The square of the scene, in screen pixels of a 1920 x 1080 view (6 per grid step): the cottage
// stands at grid x 104, in the middle of the square, and the northern lights are at the top.
const SQUARE = { x: 264, y: 230, size: 720 };
const ICON_SIZES = [
  { name: "icon-512.png", size: 512 },
  { name: "icon-192.png", size: 192 },
  { name: "apple-touch-icon.png", size: 180 },
];

async function makeIcon(browser, serverUrl, icon) {
  // The page is drawn smaller or bigger (deviceScaleFactor), so the square comes out at the icon size.
  const scale = icon.size / SQUARE.size;
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  await context.addInitScript({ path: path.join(SCREENSHOTS_DIR, "freeze.js") });
  const page = await context.newPage();
  await page.goto(serverUrl + "?season=winter&hour=23");
  await page.waitForFunction(() => window.screenshotReady === true, null, { timeout: 5000 });
  await page.addStyleTag({ content: "#clock-container { display: none; }" });
  await page.screenshot({
    path: path.join(ICONS_DIR, icon.name),
    clip: { x: SQUARE.x, y: SQUARE.y, width: SQUARE.size, height: SQUARE.size },
  });
  await context.close();
}

async function main() {
  const server = await startTestServer(path.join(SCREENSHOTS_DIR, "after-load.js"));
  const browser = await startChrome();
  for (const icon of ICON_SIZES) {
    await makeIcon(browser, server.url, icon);
  }
  await browser.close();
  await server.close();
  console.log("Icons in " + ICONS_DIR);
}

main();
