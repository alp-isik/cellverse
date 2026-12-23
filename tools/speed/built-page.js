// Shared by the tools that time the built page (dist/): its server, a slow line, and a saved answer for the weather, so no live
// service is asked.

const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const zlib = require("zlib");

// Slow 4G, the same numbers as in the tools of Chrome.
const SLOW_4G = {
  offline: false,
  latency: 562.5,
  downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8,
  uploadThroughput: (750 * 1024 * 0.9) / 8,
};
const FORECAST = "https://api.open-meteo.com/v1/forecast";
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
async function startServer() {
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
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { address: `http://localhost:${server.address().port}/`, close: () => server.close() };
}

// The weather comes as late as the first file of another host does.
async function answerWeather(context) {
  await context.route(`${FORECAST}?*`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_4G.latency));
    await route.fulfill({ json: { current: WEATHER } });
  });
}

// The same for a tool that opens a page more than once: context.route turns the cache of the browser off, and this does not.
// devTools: a CDP session of the page. No other request leaves this PC.
async function answerOutside(devTools) {
  devTools.on("Fetch.requestPaused", async ({ requestId, request }) => {
    if (!request.url.startsWith(FORECAST)) {
      await devTools.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, SLOW_4G.latency));
    await devTools.send("Fetch.fulfillRequest", {
      requestId,
      responseCode: 200,
      responseHeaders: [
        { name: "Content-Type", value: "application/json" },
        { name: "Access-Control-Allow-Origin", value: "*" },
      ],
      body: Buffer.from(JSON.stringify({ current: WEATHER })).toString("base64"),
    });
  });
  // The page itself comes over http.
  await devTools.send("Fetch.enable", { patterns: [{ urlPattern: "https://*" }] });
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

const getMiddle = (numbers) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

module.exports = {
  SLOW_4G,
  answerOutside,
  answerWeather,
  getMiddle,
  getOption,
  putBrowserFirst,
  startServer,
};
