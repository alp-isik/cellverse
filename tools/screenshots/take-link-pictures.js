// Takes 2 pictures of the real page, for index.html and public/404.html: node tools/screenshots/take-link-pictures.js
// public/link/preview.jpg is what a chat or a social network shows for a link to the page (og:image), with the clock, the place
// and the weather on it. public/link/not-found.jpg is the scene behind the words of the page for a wrong address.
// It needs a graphics card.

const path = require("path");
const { startChrome, startTestServer } = require("../test-browser.js");
const { openPainting } = require("./open-painting.js");

const OUT_DIR = path.resolve(__dirname, "../../public/link");
const PICTURES = [
  {
    file: "preview.jpg",
    // The size that a link preview asks for.
    size: { width: 1200, height: 630 },
    query: "view=thames&season=summer&hour=21.2&weather=clear",
  },
  {
    file: "not-found.jpg",
    size: { width: 1600, height: 900 },
    query: "view=fjord&season=summer&hour=22.6&weather=clear&menu=off",
    // The page for a wrong address has words of its own.
    hidden: "#title",
  },
];
const LONDON = {
  name: "London",
  country: "United Kingdom",
  country_code: "GB",
  admin1: "England",
  latitude: 51.51,
  longitude: -0.13,
  population: 8961989,
  timezone: "Europe/London",
};
const WEATHER = { temperature_2m: 19, weather_code: 0, wind_speed_10m: 8, snow_depth: 0 };

async function takePicture(browser, url, { file, size, query, hidden }) {
  const page = await openPainting(browser, url, { size, city: LONDON, weather: WEATHER, query });
  if (hidden !== undefined) {
    await page.addStyleTag({ content: `${hidden} { visibility: hidden; }` });
  }
  await page.screenshot({ path: path.join(OUT_DIR, file), type: "jpeg", quality: 85 });
  await page.context().close();
}

async function main() {
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  try {
    for (const picture of PICTURES) {
      await takePicture(browser, server.url, picture);
      console.log(picture.file);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
