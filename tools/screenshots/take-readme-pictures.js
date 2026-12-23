// Takes the pictures of the README: npm run readme:pictures, or one of them: npm run readme:pictures -- oslo
// media/oslo.jpg and media/places.jpg are 6 views of the real page each, 3 beside each other in 2 rows. The GIFs beside them
// come from tools/gif/. It needs a graphics card.

const path = require("path");
const { startChrome, startTestServer } = require("../test-browser.js");
const { openPainting } = require("./open-painting.js");

const OUT_DIR = path.resolve(__dirname, "../../media");
const COLUMNS = 3;
// A bit smaller than a screen, so the words of the title can still be read on the sheet.
const WINDOW = { width: 800, height: 450 };

const makeCity = (name, country, country_code, latitude, longitude, population, timezone) => ({
  name,
  country,
  country_code,
  latitude,
  longitude,
  population,
  timezone,
});
const OSLO = makeCity("Oslo", "Norway", "NO", 59.91, 10.75, 580000, "Europe/Oslo");
const ZURICH = makeCity("Zurich", "Switzerland", "CH", 47.37, 8.55, 341730, "Europe/Zurich");
const HONOLULU = makeCity("Honolulu", "USA", "US", 21.31, -157.86, 371657, "Pacific/Honolulu");
const GEIRANGER = makeCity("Geiranger", "Norway", "NO", 62.1, 7.21, 300, "Europe/Oslo");
const UBUD = makeCity("Ubud", "Indonesia", "ID", -8.51, 115.26, 74320, "Asia/Makassar");
const ZERMATT = makeCity("Zermatt", "Switzerland", "CH", 46.02, 7.75, 5643, "Europe/Zurich");
const NUUK = makeCity("Nuuk", "Greenland", "GL", 64.18, -51.72, 14798, "America/Nuuk");

// Each view: the city, the painting, the season, the hour, the weather and its temperature.
const SHEETS = {
  oslo: {
    tileWidth: 640,
    views: [
      [OSLO, "akerbrygge", "summer", 13, "clear", 21],
      [OSLO, "ekeberg", "summer", 13, "clear", 21],
      [OSLO, "bjorvika", "summer", 13, "clear", 21],
      [OSLO, "akerbrygge", "autumn", 22, "rain", 9],
      [OSLO, "ekeberg", "winter", 11, "clear", -6],
      [OSLO, "bjorvika", "autumn", 22, "clear", 7],
    ],
  },
  places: {
    tileWidth: 480,
    views: [
      [ZURICH, "lake", "summer", 21.2, "clear", 22],
      [HONOLULU, "beach", "summer", 13, "clear", 29],
      [GEIRANGER, "fjord", "summer", 12, "rain", 12],
      [UBUD, "rice", "summer", 8, "clear", 25],
      [ZERMATT, "valley", "winter", 12, "snow", -8],
      [NUUK, "tundra", "winter", 22.5, "clear", -11],
    ],
  },
};

async function takeView(browser, url, [city, view, season, hour, weather, temperature]) {
  const page = await openPainting(browser, url, {
    size: WINDOW,
    city,
    weather: {
      temperature_2m: temperature,
      weather_code: 0,
      wind_speed_10m: 8,
      snow_depth: season === "winter" ? 0.3 : 0,
    },
    query: new URLSearchParams({ view, season, hour, weather, temperature, menu: "off" }),
    context: { deviceScaleFactor: 2 },
  });
  const picture = await page.screenshot({ type: "png" });
  await page.context().close();
  return `data:image/png;base64,${picture.toString("base64")}`;
}

async function saveSheet(browser, file, tileWidth, pictures) {
  const tileHeight = (tileWidth * 9) / 16;
  const size = {
    width: COLUMNS * tileWidth,
    height: (pictures.length / COLUMNS) * tileHeight,
  };
  const page = await browser.newPage({ viewport: size });
  await page.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:repeat(${COLUMNS},${tileWidth}px)">` +
      pictures
        .map((picture) => `<img src="${picture}" width="${tileWidth}" height="${tileHeight}">`)
        .join(""),
  );
  await page.screenshot({ path: path.join(OUT_DIR, file), type: "jpeg", quality: 85 });
  await page.close();
}

async function main() {
  const picked = process.argv.slice(2);
  const names = picked.length > 0 ? picked : Object.keys(SHEETS);
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  try {
    for (const name of names) {
      const { tileWidth, views } = SHEETS[name];
      const pictures = [];
      for (const view of views) {
        pictures.push(await takeView(browser, server.url, view));
      }
      await saveSheet(browser, `${name}.jpg`, tileWidth, pictures);
      console.log(`${name}.jpg`);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
