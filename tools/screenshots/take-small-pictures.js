// Makes the small picture of each painted view for the menu: src/painted/views/<name>/small.webp (see src/ui/menu/scene-row.js).
// Run it after a view changed, or for a new one: node tools/screenshots/take-small-pictures.js fjord thames
// Without a name, it makes all of them.

const fs = require("fs");
const path = require("path");
const { newTestPage, startChrome, startTestServer } = require("../test-browser.js");

const VIEWS_DIR = path.resolve(__dirname, "../../src/painted/views");
// Twice the size in the menu, for a sharp screen.
const SIZE = { width: 192, height: 108 };
const LIGHT = "season=summer&hour=11&weather=clear&menu=off&quality=fine&webgl=software";

async function takeSmallPicture(browser, url, view) {
  const page = await newTestPage(browser, { viewport: { width: 960, height: 540 } });
  await page.goto(`${url}?view=${view}&${LIGHT}`);
  await page.waitForSelector(`[data-view=${view}]:not([hidden])`, {
    state: "attached",
    timeout: 120000,
  });
  const picture = await page.evaluate(async ({ width, height }) => {
    const { drawFrame } = await import("/src/world/frame-loop.js");
    // The graphics card has the picture only right after the drawing.
    drawFrame();
    const small = document.createElement("canvas");
    Object.assign(small, { width, height });
    const context = small.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(document.querySelector("[data-view]:not([hidden])"), 0, 0, width, height);
    return small.toDataURL("image/webp", 0.8);
  }, SIZE);
  await page.context().close();
  return Buffer.from(picture.split(",")[1], "base64");
}

async function main() {
  const names = process.argv.slice(2);
  const views = names.length > 0 ? names : fs.readdirSync(VIEWS_DIR);
  const server = await startTestServer();
  const browser = await startChrome();
  try {
    for (const view of views) {
      const picture = await takeSmallPicture(browser, server.url, view);
      fs.writeFileSync(path.join(VIEWS_DIR, view, "small.webp"), picture);
      console.log(`${view}: ${picture.length} bytes`);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
