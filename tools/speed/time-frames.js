// Times how long the page takes to draw one frame, for the paintings and the globe, with the graphics card of the PC.
//   node tools/speed/time-frames.js
//   node tools/speed/time-frames.js --slow    (like a slow device: the processor runs 4 times slower)
//   node tools/speed/time-frames.js --only=beach    (only the cases with this in their name)
//   node tools/speed/time-frames.js --no-card (what a PC without a graphics card shows: the sky and the coarse globe)
// It prints the average and the slowest time in milliseconds, and the time until the card has painted the frame too. At 60 frames per second, a frame has
// about 16 ms.
// It needs Chrome and the packages (run npm install once). It starts the Vite dev server, and
// Playwright drives the installed Chrome (see ../test-browser.js).

const path = require("path");
const { getCasesOfNewViews } = require("../painted-views.js");
const { newTestPage, startTestServer, startChrome } = require("../test-browser.js");

// With --slow, Chrome runs the page as on a processor this many times slower.
const SLOW_DEVICE_FACTOR = 4;
const isSlowDevice = process.argv.includes("--slow");
const hasCard = !process.argv.includes("--no-card");
// Only the cases with this in their name: --only=beach
const only = process.argv.find((word) => word.startsWith("--only="))?.slice(7) ?? "";

// Places with a wet and a dry season.
const SAVANNA = { view: "savanna", climate: "wetdry" };
const RICE = { view: "rice", climate: "wetdry" };
const RAINFOREST = { view: "rainforest", climate: "amazon" };
const HILLS = { view: "hills", climate: "drysummer" };
const STEPPE = { view: "steppe", climate: "steppe" };
const HIGHLAND = { view: "highland", climate: "coldsteppe" };
const TUNDRA = { view: "tundra", climate: "polar" };
const DESERT = { view: "desert", climate: "desert" };
const NEW_YORK = { view: "sky", at: "40.71,-74.01" };

// The painted views (see src/painted/). A "new" case changes the season or the weather in the middle of the frames.
const CASES = [
  { name: "autumn noon", values: { season: "autumn", hour: 13 } },
  { name: "autumn dusk", values: { season: "autumn", hour: 17.5 } },
  { name: "autumn night", values: { season: "autumn", hour: 23 } },
  { name: "winter rain", values: { season: "winter", hour: 13, weather: "rain" } },
  { name: "winter snow", values: { season: "winter", hour: 13, weather: "snow" } },
  { name: "city at night", values: { at: "35.69,139.69", season: "autumn", hour: 22 } },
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
  {
    name: "zojoji rain",
    values: { view: "zojoji", date: "2026-06-20", hour: 21, weather: "rain" },
  },
  {
    name: "goldenhorn rain",
    values: { view: "goldenhorn", date: "2026-03-20", hour: 21, weather: "rain" },
  },
  {
    name: "camoens rain",
    values: { view: "camoens", date: "2026-11-20", hour: 21, weather: "rain" },
  },
  {
    name: "centralpark rain",
    values: { view: "centralpark", date: "2026-07-10", hour: 13, weather: "rain" },
  },
  {
    name: "bluespoint rain",
    values: { view: "bluespoint", date: "2026-06-10", hour: 21, weather: "rain" },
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
].map(({ name, values }) => ({ name, values: { view: "lake", ...values } }));
CASES.push(...getCasesOfNewViews(CASES));

const NO_CARD_CASES = [
  { name: "sky day", values: { hour: 13 } },
  { name: "sky night", values: { hour: 23 } },
  { name: "sky rain", values: { hour: 13, weather: "rain" } },
  { name: "fast dusk", values: { season: "autumn", hour: 17, minutes: 2 } },
  { name: "globe", values: { globe: "", hour: 17, minutes: 2 } },
];

// Opens the page for a case and returns the title, where time-in-page.js puts the times.
async function readSpeedTitle(browser, pageUrl) {
  const page = await newTestPage(browser, { viewport: { width: 1280, height: 720 } });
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

async function main() {
  const server = await startTestServer(path.join(__dirname, "time-in-page.js"));
  const browser = await startChrome({ withGraphicsCard: hasCard });
  if (isSlowDevice) {
    console.log("As on a slow device: the processor runs " + SLOW_DEVICE_FACTOR + " times slower.");
  }
  console.log("case                  average ms  slowest ms  with card");
  const cases = hasCard ? CASES : NO_CARD_CASES;
  for (const testCase of cases.filter(({ name }) => name.includes(only))) {
    // art: the finished picture counts, not the small art before it.
    const values = { menu: "off", art: "fine", ...testCase.values };
    const pageUrl = server.url + "?" + new URLSearchParams(values);
    const title = await readSpeedTitle(browser, pageUrl);
    const parts = title.split(" ");
    if (parts[0] !== "SPEED") {
      console.log(testCase.name.padEnd(22) + "failed: " + title);
      continue;
    }
    const card = parts[3].padStart(11);
    console.log(testCase.name.padEnd(22) + parts[1].padStart(10) + parts[2].padStart(12) + card);
  }
  await browser.close();
  await server.close();
}

main();
