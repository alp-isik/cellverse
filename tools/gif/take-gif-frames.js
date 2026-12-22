// Takes the frames for media/globe.gif (it is linked from outside this repo): the Globe view through one whole day. The line
// between day and night stands still and the Earth turns under it, like in the app when the time passes.
//   node tools/gif/take-gif-frames.js
//   python tools/gif/make-gif.py
// It uses the frozen test page of the screenshot tool (freeze.js and after-load.js), so each frame
// is the same in every run.
// The frames go to tools/gif/out/ (not in git).

const fs = require("fs");
const path = require("path");
const { startTestServer, startChrome, newTestContext } = require("../test-browser.js");

const OUT_DIR = path.join(__dirname, "out");
const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");
const FRAME_SIZE = { width: 640, height: 360 };
// The globe turns once in this many frames. The GIF plays 8 of them in a second (see make-gif.py).
const GLOBE_FRAME_COUNT = 96;
// The clock text changes on its own timer, every 100 ms (see title.js).
const CLOCK_WAIT_MS = 150;

async function openTestPage(browser, serverUrl, values) {
  const context = await newTestContext(browser, { viewport: FRAME_SIZE });
  await context.addInitScript({ path: path.join(SCREENSHOTS_DIR, "freeze.js") });
  const page = await context.newPage();
  await page.goto(serverUrl + "?" + new URLSearchParams(values).toString());
  await page.waitForFunction(() => window.screenshotReady === true, null, { timeout: 30000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return page;
}

async function saveFrame(page, frame) {
  const fileName = "frame-" + String(frame).padStart(3, "0") + ".png";
  await page.screenshot({ path: path.join(OUT_DIR, fileName) });
}

// All frames come from one page: a new page would turn the globe back to the place.
async function takeGlobeFrames(browser, serverUrl) {
  // The equinox, at dusk in Oslo: day on the left, night on the right.
  const values = {
    globe: "",
    date: "2026-09-22",
    hour: 18,
    weather: "clear",
    menu: "off",
    // The processor draws the painted globe, so every PC gives the same frames.
    webgl: "software",
  };
  const page = await openTestPage(browser, serverUrl, values);
  for (let frame = 0; frame < GLOBE_FRAME_COUNT; frame++) {
    const hour = (values.hour + (frame / GLOBE_FRAME_COUNT) * 24) % 24;
    await page.evaluate(async (pageHour) => {
      const { getDateAtHour, setPageTime } = await import("/src/core/time.js");
      const { drawFrame } = await import("/src/world/frame-loop.js");
      setPageTime(getDateAtHour(new Date(), pageHour));
      drawFrame();
    }, hour);
    await page.waitForTimeout(CLOCK_WAIT_MS);
    await saveFrame(page, frame);
  }
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const server = await startTestServer(path.join(SCREENSHOTS_DIR, "after-load.js"));
  const browser = await startChrome();
  await takeGlobeFrames(browser, server.url);
  await browser.close();
  await server.close();
  console.log(`Frames in ${OUT_DIR}. Next: python tools/gif/make-gif.py`);
}

main();
