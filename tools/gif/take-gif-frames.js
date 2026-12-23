// Takes the frames for the GIFs in media/. They are linked from outside this repo, so they keep their names.
// - globe: the Globe view through one whole day. The line between day and night stands still and the Earth turns under it,
//   like in the app when the time passes.
// - tour: 4 places of Oslo in 4 seasons, each from the day into the night.
//   node tools/gif/take-gif-frames.js globe     (or tour)
//   python tools/gif/make-gif.py globe          (or tour)
// The globe comes from the running page and needs a graphics card. The tour uses the frozen test page of the screenshot tool
// (freeze.js and after-load.js), so each frame is the same in every run.
// The frames go to tools/gif/out/ (not in git).

const fs = require("fs");
const path = require("path");
const { startTestServer, startChrome, newTestContext } = require("../test-browser.js");

const OUT_DIR = path.join(__dirname, "out");
const SCREENSHOTS_DIR = path.join(__dirname, "..", "screenshots");
const FRAME_SIZE = { width: 960, height: 540 };
// The globe turns once in this many frames.
const GLOBE_FRAME_COUNT = 72;
// The maps, the clouds and the names fade in.
const GLOBE_WAIT_MS = 8000;
// The clock text and the names of the cities follow the time a moment later.
const TURN_WAIT_MS = 300;
// The paintings of the tour with the hours of their first and last frame, around their own sunset.
const TOUR_VIEWS = [
  { view: "damstredet", season: "summer", from: 18.5, to: 23.5 },
  { view: "akerselva", season: "autumn", from: 15, to: 19.5 },
  { view: "akerbrygge", season: "winter", from: 13.5, to: 18 },
  { view: "sognsvann", season: "spring", from: 18, to: 22.3 },
];
const TOUR_FRAMES_PER_VIEW = 9;
// The name of the scene fades in.
const NAME_WAIT_MS = 1500;

async function openFrozenPage(browser, serverUrl, values) {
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

async function takeGlobeFrames() {
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  const context = await newTestContext(browser, {
    viewport: FRAME_SIZE,
    timezoneId: "Europe/Oslo",
  });
  const page = await context.newPage();
  // Dusk in Oslo: day on the left, night on the right.
  const startHour = 18;
  await page.goto(`${server.url}?globe&hour=${startHour}&weather=clear&menu=off`);
  await page.waitForTimeout(GLOBE_WAIT_MS);
  for (let frame = 0; frame < GLOBE_FRAME_COUNT; frame++) {
    const hour = (startHour + (frame / GLOBE_FRAME_COUNT) * 24) % 24;
    await page.evaluate(async (pageHour) => {
      const { getDateAtHour, setPageTime } = await import("/src/core/time.js");
      setPageTime(getDateAtHour(new Date(), pageHour));
    }, hour);
    await page.waitForTimeout(TURN_WAIT_MS);
    await saveFrame(page, frame);
  }
  await browser.close();
  await server.close();
}

// A painting starts with the hour of its page, so each frame has a page of its own.
async function takeTourFrames() {
  const server = await startTestServer(path.join(SCREENSHOTS_DIR, "after-load.js"));
  const browser = await startChrome();
  let frame = 0;
  for (const { view, season, from, to } of TOUR_VIEWS) {
    for (let step = 0; step < TOUR_FRAMES_PER_VIEW; step++) {
      const page = await openFrozenPage(browser, server.url, {
        view,
        season,
        hour: from + ((to - from) * step) / (TOUR_FRAMES_PER_VIEW - 1),
        weather: "clear",
        menu: "off",
        art: "fine",
        webgl: "software",
      });
      await page.waitForTimeout(NAME_WAIT_MS);
      await saveFrame(page, frame);
      await page.context().close();
      frame += 1;
    }
  }
  await browser.close();
  await server.close();
}

const GIFS = { globe: takeGlobeFrames, tour: takeTourFrames };

async function main() {
  const name = process.argv[2];
  if (!Object.hasOwn(GIFS, name)) {
    console.log("Which one? node tools/gif/take-gif-frames.js globe, or tour");
    return;
  }
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await GIFS[name]();
  console.log(`Frames in ${OUT_DIR}. Next: python tools/gif/make-gif.py ${name}`);
}

main();
