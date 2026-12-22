// Times how long a visitor waits for the first picture, like on a slow phone: the built page, an empty cache, a
// processor that is 4 times slower and Slow 4G. Run npm run build first.
//   node tools/speed/time-first-picture.js              (each case 3 times, the middle one counts)
//   node tools/speed/time-first-picture.js --only=globe (only the cases with this in their name)
//   node tools/speed/time-first-picture.js --runs=5
//   node tools/speed/time-first-picture.js --files      (also when each file came, how big it is, and the slow steps)
//   node tools/speed/time-first-picture.js --film=<folder> (also the pictures that the visitor sees on the way)
//   node tools/speed/time-first-picture.js --dist=<folder> (another build, to compare)
//   node tools/speed/time-first-picture.js --windows    (the graphics card of a Windows PC: slow to start its programs)
// first: the first true picture shows. sharp: the fine one begins to fade in over it. Times are in seconds, sizes in KB.
// The weather is a saved answer, so no live service is asked.

const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const zlib = require("zlib");
const { newTestContext, startChrome } = require("../test-browser.js");

const SLOWER = 4;
// Slow 4G, the same numbers as in the tools of Chrome.
const SLOW_4G = {
  offline: false,
  latency: 562.5,
  downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8,
  uploadThroughput: (750 * 1024 * 0.9) / 8,
};
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};
const MOST_SECONDS = 60;
const FADE_MS = 1500;
const OSLO = { latitude: 59.913, longitude: 10.746 };
// The answer of Open-Meteo for a dry winter evening.
const WEATHER = {
  temperature_2m: -2,
  weather_code: 1,
  wind_speed_10m: 7,
  wind_direction_10m: 200,
  cloud_cover_low: 10,
  cloud_cover_mid: 10,
  cloud_cover_high: 20,
  snow_depth: 0.08,
};

// place: a visitor who was here before. moment: the clock of the page.
const CASES = [
  { name: "Oslo at night", place: OSLO, moment: "2026-12-22T22:30:00+01:00" },
  { name: "Oslo in the evening", place: OSLO, moment: "2026-12-22T15:00:00+01:00" },
  { name: "Oslo by day", place: OSLO, moment: "2026-07-08T13:00:00+02:00" },
  { name: "Bergen", place: { latitude: 60.391, longitude: 5.324 }, moment: "2026-07-08T13:00Z" },
  { name: "first visit, globe", place: null, moment: "2026-12-22T22:30:00+01:00" },
];

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const PACKED = [".html", ".js", ".css", ".json", ".webmanifest"];

const getOption = (name) =>
  process.argv.find((word) => word.startsWith(`--${name}=`))?.slice(name.length + 3);

const DIST_DIR = path.resolve(getOption("dist") ?? path.join(__dirname, "../../dist"));

// Gives the files of dist/ like GitHub Pages does: text is packed with gzip.
function startServer() {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = path.join(DIST_DIR, name === "/" ? "index.html" : name);
    if (!file.startsWith(DIST_DIR) || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    const kind = path.extname(file);
    const bytes = fs.readFileSync(file);
    const isPacked = PACKED.includes(kind);
    response.writeHead(200, {
      "Content-Type": TYPES[kind] ?? "application/octet-stream",
      "Cache-Control": "max-age=600",
      ...(isPacked && { "Content-Encoding": "gzip" }),
    });
    response.end(isPacked ? zlib.gzipSync(bytes) : bytes);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// Runs in the page before its own code: it notes when the first picture shows, and when the fine one does.
function watchPage({ place, moment, isGlobe }) {
  // Only the date is another one: the page still runs at real speed.
  const later = moment - Date.now();
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...values) {
      super(...(values.length === 0 ? [RealDate.now() + later] : values));
    }
    static now() {
      return RealDate.now() + later;
    }
  };
  if (place !== null) {
    localStorage.setItem("digitalClockPlace", JSON.stringify(place));
  }
  window.firstPicture = { first: null, sharp: null };
  window.longTasks = [];
  new PerformanceObserver((list) => {
    window.longTasks.push(...list.getEntries().map((task) => [task.startTime, task.duration]));
  }).observe({ type: "longtask", buffered: true });
  const kind = isGlobe ? ".globe-view" : ".painted-view";
  const note = (name) => (window.firstPicture[name] ??= performance.now());
  function look() {
    const canvas = document.querySelector(kind + ":not([hidden])");
    // data-art says what the canvas shows. A canvas without it shows its fine art at once.
    const art = canvas === null ? null : (canvas.dataset.art ?? "fine");
    // The picture is on the screen after this frame.
    if (art !== null && art !== "none") {
      requestAnimationFrame(() => note("first"));
    }
    if (art === "fine") {
      requestAnimationFrame(() => note("sharp"));
    }
    if (window.firstPicture.sharp === null) {
      requestAnimationFrame(look);
    }
  }
  requestAnimationFrame(look);
}

async function filmPage(devTools, folder) {
  fs.mkdirSync(folder, { recursive: true });
  let start = null;
  devTools.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    start ??= metadata.timestamp;
    const seconds = (metadata.timestamp - start).toFixed(2).padStart(5, "0");
    fs.writeFileSync(path.join(folder, seconds + ".jpg"), Buffer.from(data, "base64"));
    devTools.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await devTools.send("Page.startScreencast", { format: "jpeg", quality: 80, maxWidth: 390 });
}

// The browser goes before the other programs of this PC, or their work counts too.
async function putBrowserFirst(browser) {
  const devTools = await browser.newBrowserCDPSession();
  const { processInfo } = await devTools.send("SystemInfo.getProcessInfo");
  for (const { id } of processInfo) {
    os.setPriority(id, os.constants.priority.PRIORITY_HIGH);
  }
  await devTools.detach();
}

async function openOnce(browser, address, testCase, filmFolder) {
  const context = await newTestContext(browser, { ...PHONE, timezoneId: "Europe/Oslo" });
  await context.route("https://api.open-meteo.com/v1/forecast?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_4G.latency));
    await route.fulfill({ json: { current: WEATHER } });
  });
  const page = await context.newPage();
  await page.addInitScript(watchPage, {
    place: testCase.place,
    moment: Date.parse(testCase.moment),
    isGlobe: testCase.place === null,
  });
  page.on("pageerror", (error) => console.log("   error: " + error.message));
  page.on("console", (message) => {
    if (message.type() === "warning") {
      console.log("   " + message.text());
    }
  });
  const files = new Map();
  const devTools = await context.newCDPSession(page);
  await devTools.send("Network.enable");
  await devTools.send("Network.emulateNetworkConditions", SLOW_4G);
  await devTools.send("Emulation.setCPUThrottlingRate", { rate: SLOWER });
  devTools.on("Network.requestWillBeSent", ({ requestId, request, timestamp }) => {
    files.set(requestId, { url: request.url, from: timestamp, to: null, size: 0 });
  });
  devTools.on("Network.loadingFinished", ({ requestId, timestamp, encodedDataLength }) => {
    Object.assign(files.get(requestId) ?? {}, { to: timestamp, size: encodedDataLength });
  });
  if (filmFolder !== null) {
    await filmPage(devTools, filmFolder);
  }
  await putBrowserFirst(browser);
  await page.goto(address, { waitUntil: "commit" });
  await page
    .waitForFunction(() => window.firstPicture.sharp !== null, null, {
      timeout: MOST_SECONDS * 1000,
      polling: 100,
    })
    .catch(() => {});
  const { first, sharp } = await page.evaluate(() => window.firstPicture);
  if (filmFolder !== null) {
    // The fine picture still fades in.
    await page.waitForTimeout(FADE_MS);
  }
  const view = await page.evaluate(
    () => document.querySelector(".painted-view:not([hidden])")?.dataset.view ?? "",
  );
  const longTasks = await page.evaluate(() => window.longTasks);
  await context.close();
  const start = Math.min(...[...files.values()].map(({ from }) => from));
  const list = [...files.values()]
    .filter(({ url }) => url.startsWith(address))
    .map(({ url, from, to, size }) => ({
      name: url.slice(address.length) || "index.html",
      from: from - start,
      to: to === null ? null : to - start,
      size: size / 1024,
    }));
  return { first: first / 1000, sharp: sharp / 1000, view, files: list, longTasks };
}

const getMiddle = (numbers) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
const write = (number) => number.toFixed(1).padStart(6);
const writeRange = (numbers) =>
  `${write(getMiddle(numbers))} (${Math.min(...numbers).toFixed(1)} - ${Math.max(...numbers).toFixed(1)})`;

function printFiles({ files, longTasks }) {
  for (const { name, from, to, size } of files) {
    const end = to === null ? "  open" : write(to);
    console.log(`   ${write(from)} ${end} ${size.toFixed(0).padStart(5)} KB  ${name}`);
  }
  const slow = longTasks.filter(([, duration]) => duration > 150);
  const words = slow.map(([from, duration]) => `${write(from / 1000)} for ${write(duration)} ms`);
  console.log("    slow steps: " + words.join(", "));
}

async function main() {
  const only = getOption("only") ?? "";
  const runs = Number(getOption("runs") ?? 3);
  const film = getOption("film");
  const isLikePhone = !process.argv.includes("--windows");
  const server = await startServer();
  const address = `http://localhost:${server.address().port}/`;
  console.log(
    "case".padEnd(24) + "first".padStart(6) + "sharp".padStart(20) + "KB until first".padStart(28),
  );
  for (const testCase of CASES.filter(({ name }) => name.includes(only))) {
    const results = [];
    for (let run = 0; run < runs; run++) {
      // A new browser: its shaders are not ready from the last run.
      const browser = await startChrome({ withGraphicsCard: true, isLikePhone });
      const folder = film === undefined ? null : path.join(film, testCase.name, String(run + 1));
      results.push(await openOnce(browser, address, testCase, folder));
      await browser.close();
    }
    const firsts = results.map(({ first }) => first);
    const middle = results.find(({ first }) => first === getMiddle(firsts));
    const loaded = middle.files.filter(({ to }) => to !== null && to <= middle.first);
    const size = loaded.reduce((sum, file) => sum + file.size, 0);
    console.log(
      testCase.name.padEnd(24) +
        writeRange(firsts).padEnd(24) +
        writeRange(results.map(({ sharp }) => sharp)).padEnd(24) +
        size.toFixed(0).padStart(6) +
        "  " +
        middle.view,
    );
    if (process.argv.includes("--files")) {
      printFiles(middle);
    }
  }
  server.close();
}

main();
