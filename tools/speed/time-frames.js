// Times how long the clock takes to draw one frame, for each season by day, winter by night, and 2 joins.
//   node tools/speed/time-frames.js
//   node tools/speed/time-frames.js --slow    (like a slow device: the processor runs 4 times slower)
//   node tools/speed/time-frames.js --painted (the painted views, with the graphics card; also with --slow)
//   node tools/speed/time-frames.js --modes   (each display mode at cell 1, 2 and 3, on 2 screens)
// It prints the average and the slowest time in milliseconds. At 60 frames per second, a frame has
// about 16 ms.
// It needs Chrome and the packages (run npm install once). It starts the Vite dev server, and
// Playwright drives the installed Chrome (see ../test-browser.js).

const path = require("path");
const { newTestPage, startTestServer, startChrome } = require("../test-browser.js");

// With --slow, Chrome runs the page as on a processor this many times slower.
const SLOW_DEVICE_FACTOR = 4;
const isSlowDevice = process.argv.includes("--slow");
const isModeTable = process.argv.includes("--modes");
const isPainted = process.argv.includes("--painted");
// Only the cases with this in their name: --only=beach
const only = process.argv.find((word) => word.startsWith("--only="))?.slice(7) ?? "";

// The screens of the mode table: a 4K screen at 120 % (3200 x 1800 page pixels) and a laptop.
const SCREENS = [
  { name: "4K", viewport: { width: 3200, height: 1800 }, deviceScaleFactor: 1.2 },
  { name: "laptop", viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
];
const TABLE_MODES = ["pixel", "mosaic", "ascii", "dots", "braille"];
const TABLE_CELL_SIZES = [1, 2, 3];

const CASES = [
  { name: "spring day", values: { season: "spring", hour: 12 } },
  { name: "summer day", values: { season: "summer", hour: 12 } },
  { name: "autumn day", values: { season: "autumn", hour: 12 } },
  { name: "winter day", values: { season: "winter", hour: 12 } },
  { name: "winter night", values: { season: "winter", hour: 23 } },
  // The mild winter park, and in a storm, where its bare trees sway in every frame.
  { name: "mild winter day", values: { climate: "wet", season: "winter", hour: 12 } },
  {
    name: "mild winter storm",
    values: { climate: "wet", season: "winter", hour: 12, weather: "storm" },
  },
  // The summer lake, at a place away from the sea (see summer-lake.js).
  { name: "summer lake day", values: { land: "hills", season: "summer", hour: 12 } },
  // The water of the place (see water.js): a river, the open sea in winter, and fields in a join.
  { name: "river spring day", values: { land: "river", season: "spring", hour: 12 } },
  // The desert (see desert.js) and the dry summer hills (see dry-hills.js), with their haze.
  { name: "desert day", values: { climate: "desert", land: "flat", season: "summer", hour: 12 } },
  {
    name: "desert join",
    values: { climate: "desert", land: "flat", tour: "paused", cam: 0.5, hour: 12 },
  },
  {
    name: "dry hills day",
    values: { climate: "wet", land: "hills", season: "summer", hour: 12 },
  },
  { name: "sea winter day", values: { land: "steep", season: "winter", hour: 12 } },
  {
    name: "fields join autumn-winter",
    values: { land: "flat", tour: "paused", cam: 1.5, hour: 12 },
  },
  // Dusk while the day runs fast: the colors change in every frame, so every cache draws again.
  { name: "fast dusk autumn", values: { season: "autumn", hour: 17, minutes: 2 } },
  { name: "fast dusk winter", values: { season: "winter", hour: 14.5, minutes: 2 } },
  // The Globe view (see globe.js), with the night side and its city lights.
  { name: "globe dusk", values: { globe: "", hour: 17, minutes: 2 } },
  // Halfway through a slide: 2 seasons and the join between them are on the screen.
  { name: "join summer-autumn", values: { tour: "paused", cam: 0.5, hour: 12 } },
  { name: "join autumn-winter", values: { tour: "paused", cam: 1.5, hour: 12 } },
];

// Places with a wet and a dry season.
const SAVANNA = { view: "savanna", climate: "wetdry" };
const RICE = { view: "rice", climate: "wetdry" };
const RAINFOREST = { view: "rainforest", climate: "amazon" };
const HILLS = { view: "hills", climate: "drysummer" };
const STEPPE = { view: "steppe", climate: "steppe" };
const HIGHLAND = { view: "highland", climate: "coldsteppe" };
const TUNDRA = { view: "tundra", climate: "polar" };
const DESERT = { view: "desert", climate: "desert" };
const NEW_YORK = {
  view: "sky",
  skyline: "US/New York",
  at: "40.71,-74.01",
  zone: "America/New_York",
};

// The painted views (see src/painted/). A "new" case changes the season or the weather in the middle of the frames.
const PAINTED_CASES = [
  { name: "autumn noon", values: { season: "autumn", hour: 13 } },
  { name: "autumn dusk", values: { season: "autumn", hour: 17.5 } },
  { name: "autumn night", values: { season: "autumn", hour: 23 } },
  { name: "winter rain", values: { season: "winter", hour: 13, weather: "rain" } },
  { name: "winter snow", values: { season: "winter", hour: 13, weather: "snow" } },
  { name: "city at night", values: { season: "autumn", hour: 22, skyline: "" } },
  { name: "slow drift", values: { season: "autumn", hour: 13, camera: "drift" } },
  { name: "fast dusk", values: { season: "autumn", hour: 17, minutes: 2 } },
  { name: "new season", values: { season: "autumn", hour: 13, newSeason: "winter" } },
  { name: "new weather", values: { season: "autumn", hour: 13, newWeather: "rain" } },
  {
    name: "fjord new weather",
    values: { view: "fjord", season: "summer", hour: 13, newWeather: "rain" },
  },
  { name: "painted globe", values: { globe: "", hour: 17, minutes: 2 } },
  { name: "quality pixel", values: { season: "autumn", hour: 13, quality: "pixel" } },
  { name: "fjord noon", values: { view: "fjord", season: "summer", hour: 13 } },
  { name: "fjord night", values: { view: "fjord", season: "autumn", hour: 23 } },
  { name: "fjord snow", values: { view: "fjord", season: "winter", hour: 13, weather: "snow" } },
  { name: "forest morning", values: { view: "forest", season: "summer", hour: 9 } },
  { name: "forest night", values: { view: "forest", season: "summer", hour: 23 } },
  { name: "beach noon", values: { view: "beach", season: "summer", hour: 13 } },
  { name: "beach rain", values: { view: "beach", season: "autumn", hour: 13, weather: "rain" } },
  { name: "valley noon", values: { view: "valley", season: "summer", hour: 13 } },
  { name: "valley snow", values: { view: "valley", season: "winter", hour: 13, weather: "snow" } },
  { name: "harbour noon", values: { view: "harbour", season: "summer", hour: 13 } },
  {
    name: "harbour rain",
    values: { view: "harbour", season: "autumn", hour: 20, weather: "rain" },
  },
  { name: "savanna noon", values: { ...SAVANNA, date: "2026-02-10", hour: 13 } },
  { name: "savanna dusk", values: { ...SAVANNA, date: "2026-02-10", hour: 16.6 } },
  { name: "savanna rain", values: { ...SAVANNA, date: "2026-08-20", hour: 13, weather: "rain" } },
  { name: "rice noon", values: { ...RICE, date: "2026-08-20", hour: 13 } },
  { name: "rice night", values: { ...RICE, date: "2026-08-20", hour: 23 } },
  { name: "rice rain", values: { ...RICE, date: "2026-08-20", hour: 13, weather: "rain" } },
  { name: "rainforest noon", values: { ...RAINFOREST, date: "2026-05-10", hour: 13 } },
  { name: "rainforest dawn", values: { ...RAINFOREST, date: "2026-10-10", hour: 5.8 } },
  {
    name: "rainforest rain",
    values: { ...RAINFOREST, date: "2026-05-10", hour: 13, weather: "rain" },
  },
  { name: "hills harvest", values: { ...HILLS, date: "2026-11-10", hour: 11 } },
  { name: "hills summer", values: { ...HILLS, date: "2026-07-25", hour: 18 } },
  { name: "hills rain", values: { ...HILLS, date: "2026-12-10", hour: 13, weather: "rain" } },
  { name: "desert noon", values: { ...DESERT, date: "2026-10-10", hour: 13 } },
  { name: "desert dust", values: { ...DESERT, date: "2026-04-10", hour: 17, wind: 39 } },
  { name: "desert night", values: { ...DESERT, date: "2026-05-10", hour: 23 } },
  { name: "steppe summer", values: { ...STEPPE, date: "2026-07-05", hour: 16 } },
  { name: "steppe night", values: { ...STEPPE, date: "2026-07-05", hour: 22 } },
  {
    name: "steppe snow",
    values: { ...STEPPE, date: "2026-01-20", hour: 11, weather: "snow", wind: 30 },
  },
  { name: "highland noon", values: { ...HIGHLAND, date: "2026-08-10", hour: 13 } },
  { name: "highland night", values: { ...HIGHLAND, date: "2026-08-10", hour: 23 } },
  {
    name: "highland snow",
    values: { ...HIGHLAND, date: "2026-01-15", hour: 11, weather: "snow", wind: 30 },
  },
  { name: "tundra summer", values: { ...TUNDRA, date: "2026-07-10", hour: 13 } },
  { name: "tundra ice", values: { ...TUNDRA, date: "2026-03-10", hour: 13 } },
  {
    name: "tundra polar night",
    values: { ...TUNDRA, date: "2026-12-20", hour: 22, weather: "snow", wind: 30 },
  },
  { name: "sky noon", values: { view: "sky", date: "2026-10-15", hour: 13 } },
  { name: "sky aurora", values: { view: "sky", season: "winter", hour: 23 } },
  { name: "sky city noon", values: { ...NEW_YORK, date: "2026-10-15", hour: 13 } },
  { name: "sky city night", values: { ...NEW_YORK, date: "2026-10-15", hour: 21 } },
  { name: "thames noon", values: { view: "thames", date: "2026-07-08", hour: 13 } },
  {
    name: "thames rain",
    values: { view: "thames", date: "2026-11-10", hour: 17.2, weather: "rain" },
  },
  { name: "thames fog", values: { view: "thames", date: "2026-01-14", hour: 12, weather: "fog" } },
  { name: "primrose noon", values: { view: "primrose", date: "2026-07-08", hour: 13 } },
  { name: "primrose night", values: { view: "primrose", date: "2026-10-24", hour: 21 } },
  {
    name: "primrose snow",
    values: { view: "primrose", date: "2026-01-14", hour: 12, weather: "snow" },
  },
  {
    name: "akerbrygge rain",
    values: { view: "akerbrygge", date: "2026-10-24", hour: 20, weather: "rain" },
  },
  { name: "bjorvika night", values: { view: "bjorvika", date: "2026-10-24", hour: 21 } },
  {
    name: "karljohan rain",
    values: { view: "karljohan", date: "2026-10-24", hour: 20, weather: "rain" },
  },
  {
    name: "holmenkollen snow",
    values: { view: "holmenkollen", date: "2026-01-20", hour: 20, weather: "snow" },
  },
  {
    name: "damstredet snow",
    values: { view: "damstredet", date: "2026-01-20", hour: 18, weather: "snow" },
  },
  { name: "sognsvann noon", values: { view: "sognsvann", date: "2026-07-08", hour: 13 } },
  { name: "sognsvann winter", values: { view: "sognsvann", date: "2026-01-20", hour: 12 } },
  { name: "dyna noon", values: { view: "dyna", date: "2026-07-08", hour: 13 } },
  { name: "dyna storm", values: { view: "dyna", date: "2026-10-12", hour: 15, weather: "storm" } },
  { name: "akerselva noon", values: { view: "akerselva", date: "2026-07-08", hour: 13 } },
  { name: "akerselva winter", values: { view: "akerselva", date: "2026-01-20", hour: 12 } },
  { name: "ekeberg noon", values: { view: "ekeberg", date: "2026-07-08", hour: 13 } },
  { name: "ekeberg night", values: { view: "ekeberg", date: "2026-10-24", hour: 21 } },
  {
    name: "ekeberg snow",
    values: { view: "ekeberg", date: "2026-01-14", hour: 12, weather: "snow" },
  },
].map(({ name, values }) => ({ name, values: { painted: "on", view: "lake", ...values } }));

// Opens the page for a case and returns the title, where time-in-page.js puts the times.
async function readSpeedTitle(
  browser,
  pageUrl,
  screen = { viewport: { width: 1280, height: 720 } },
) {
  const page = await newTestPage(browser, screen);
  if (isSlowDevice) {
    // The Chrome DevTools Protocol can slow down the processor for a page.
    const devTools = await page.context().newCDPSession(page);
    await devTools.send("Emulation.setCPUThrottlingRate", { rate: SLOW_DEVICE_FACTOR });
  }
  await page.goto(pageUrl);
  await page
    .waitForFunction(() => document.title.startsWith("SPEED"), null, { timeout: 30000 })
    .catch(() => {});
  const title = await page.title();
  await page.context().close();
  return title;
}

// Prints the ms per frame of each display mode: the whole frame, and the display mode alone.
async function printModeTable(browser, serverUrl) {
  console.log("screen  mode     cell  frame ms  mode ms");
  for (const screen of SCREENS) {
    for (const mode of TABLE_MODES) {
      for (const cell of TABLE_CELL_SIZES) {
        const values = {
          menu: "off",
          painted: "off",
          season: "winter",
          hour: 15,
          mode: mode,
          cell: cell,
        };
        const title = await readSpeedTitle(
          browser,
          serverUrl + "?" + new URLSearchParams(values),
          screen,
        );
        const parts = title.split(" ");
        const start = screen.name.padEnd(8) + mode.padEnd(9) + String(cell).padStart(4);
        if (parts[0] !== "SPEED") {
          console.log(start + "  failed: " + title);
          continue;
        }
        console.log(start + parts[1].padStart(10) + parts[3].padStart(9));
      }
    }
  }
}

async function main() {
  const server = await startTestServer(path.join(__dirname, "time-in-page.js"));
  const browser = await startChrome({ withGraphicsCard: isPainted });
  if (isModeTable) {
    await printModeTable(browser, server.url);
    await browser.close();
    await server.close();
    return;
  }

  if (isSlowDevice) {
    console.log("As on a slow device: the processor runs " + SLOW_DEVICE_FACTOR + " times slower.");
  }
  // With the graphics card: the time until it has painted the frame too.
  console.log("case                  average ms  slowest ms" + (isPainted ? "  with card" : ""));
  const cases = isPainted ? PAINTED_CASES : CASES;
  for (const testCase of cases.filter(({ name }) => name.includes(only))) {
    const pageUrl =
      server.url +
      "?" +
      new URLSearchParams({ menu: "off", painted: "off", ...testCase.values }).toString();
    const title = await readSpeedTitle(browser, pageUrl);
    const parts = title.split(" ");
    if (parts[0] !== "SPEED") {
      console.log(testCase.name.padEnd(22) + "failed: " + title);
      continue;
    }
    const card = isPainted ? parts[4].padStart(11) : "";
    console.log(testCase.name.padEnd(22) + parts[1].padStart(10) + parts[2].padStart(12) + card);
  }
  await browser.close();
  await server.close();
}

main();
