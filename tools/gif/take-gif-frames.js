// Takes the frames for the GIF at the top of the README: the camera goes once around the world
// (summer, autumn, winter, spring and back to summer) at midday, while clouds and birds move on.
//   node tools/gif/take-gif-frames.js
//   python tools/gif/make-gif.py
// It uses the frozen test page of the screenshot tool (freeze.js and after-load.js), so each frame
// is the same in every run: ?cam= places the camera, and ?seconds= sets the animation clock.
// The frames go to tools/gif/out/ (not in git).

const fs = require("fs");
const path = require("path");
const { startTestServer, startChrome, newTestContext } = require("../test-browser.js");

const OUT_DIR = path.join(__dirname, "out");
const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");
// 640 x 360 is 2 screen pixels for each grid step, so the pixel art stays sharp.
const FRAME_SIZE = { width: 640, height: 360 };
const FRAMES_PER_SECOND = 8;
// The camera spends this many seconds on each of the 4 seasons and the join after it.
const SECONDS_PER_SEASON = 2.5;
const SEASON_COUNT = 4;

async function takeFrame(browser, serverUrl, frame, frameCount) {
  const values = {
    tour: "paused",
    cam: ((frame / frameCount) * SEASON_COUNT).toFixed(4),
    hour: 12,
    seconds: (5 + frame / FRAMES_PER_SECOND).toFixed(3),
    // The test page has no network, so it gets a fixed weather and temperature. Then the GIF shows
    // the weather line under the clock, like the real app.
    weather: "clear",
    temperature: 14,
    // The GIF shows the scene, without the panel.
    panel: "off",
  };
  const context = await newTestContext(browser, { viewport: FRAME_SIZE });
  await context.addInitScript({ path: path.join(SCREENSHOTS_DIR, "freeze.js") });
  const page = await context.newPage();
  await page.goto(serverUrl + "?" + new URLSearchParams(values).toString());
  await page.waitForFunction(() => window.screenshotReady === true, null, { timeout: 5000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const fileName = "frame-" + String(frame).padStart(3, "0") + ".png";
  await page.screenshot({ path: path.join(OUT_DIR, fileName) });
  await context.close();
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const frameCount = Math.round(SECONDS_PER_SEASON * SEASON_COUNT * FRAMES_PER_SECOND);

  const server = await startTestServer(path.join(SCREENSHOTS_DIR, "after-load.js"));
  const browser = await startChrome();
  for (let frame = 0; frame < frameCount; frame++) {
    await takeFrame(browser, server.url, frame, frameCount);
  }
  await browser.close();
  await server.close();
  console.log(`${frameCount} frames in ${OUT_DIR}. Next: python tools/gif/make-gif.py`);
}

main();
