// Takes the frames for the 2 GIFs in media/ (globe.gif is linked from outside this repo):
// - tour: the camera goes once around the world (summer, autumn, winter, spring and back to summer)
//   at midday, while clouds and birds move on.
// - globe: the Globe view through one whole day. The line between day and night stands still and the
//   Earth turns under it, like in the app when the time passes.
//   node tools/gif/take-gif-frames.js tour      (or globe)
//   python tools/gif/make-gif.py tour           (or globe)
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
// The globe turns once in this many frames. The GIF plays them at the same speed as the tour.
const GLOBE_FRAME_COUNT = 96;
// The clock text changes on its own timer, every 100 ms (see title.js).
const CLOCK_WAIT_MS = 150;

async function openTestPage(browser, serverUrl, values) {
  const context = await newTestContext(browser, { viewport: FRAME_SIZE });
  await context.addInitScript({ path: path.join(SCREENSHOTS_DIR, "freeze.js") });
  const page = await context.newPage();
  await page.goto(serverUrl + "?" + new URLSearchParams(values).toString());
  await page.waitForFunction(() => window.screenshotReady === true, null, { timeout: 5000 });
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

async function takeTourFrame(browser, serverUrl, frame, frameCount) {
  const values = {
    tour: "paused",
    cam: ((frame / frameCount) * SEASON_COUNT).toFixed(4),
    hour: 12,
    seconds: (5 + frame / FRAMES_PER_SECOND).toFixed(3),
    // The test page has no network, so it gets a fixed weather and temperature. Then the GIF shows
    // the weather line under the clock, like the real app.
    weather: "clear",
    temperature: 14,
    // The GIF shows the scene, without the menu. The camera glides only between drawn scenes.
    menu: "off",
    painted: "off",
  };
  const page = await openTestPage(browser, serverUrl, values);
  await saveFrame(page, frame);
  await page.context().close();
}

async function takeTourFrames(browser, serverUrl) {
  const frameCount = Math.round(SECONDS_PER_SEASON * SEASON_COUNT * FRAMES_PER_SECOND);
  for (let frame = 0; frame < frameCount; frame++) {
    await takeTourFrame(browser, serverUrl, frame, frameCount);
  }
}

// All frames come from one page: a new page would turn the globe back to the place.
async function takeGlobeFrames(browser, serverUrl) {
  // The equinox, at dusk in Oslo: day on the left, night on the right.
  const values = { globe: "", date: "2026-09-22", hour: 18, weather: "clear", menu: "off" };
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

const TAKE_FRAMES = { tour: takeTourFrames, globe: takeGlobeFrames };

async function main() {
  const name = process.argv[2];
  if (!Object.hasOwn(TAKE_FRAMES, name)) {
    console.error("Say which GIF: tour or globe.");
    process.exit(1);
  }
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const server = await startTestServer(path.join(SCREENSHOTS_DIR, "after-load.js"));
  const browser = await startChrome();
  await TAKE_FRAMES[name](browser, server.url);
  await browser.close();
  await server.close();
  console.log(`Frames in ${OUT_DIR}. Next: python tools/gif/make-gif.py ${name}`);
}

main();
