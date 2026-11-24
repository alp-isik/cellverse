// Makes the app icons and the favicon from a pixel picture of 32 x 32 pixels (src/ui/icon-picture.js):
// summer, "12:00", with day on the left and night on the right.
//   node tools/icons/make-icons.js
// Chrome draws the picture bigger, with sharp pixels, and each size is saved as a PNG in public/icons/.
// Vite copies public/ next to the built page. On the page, tab-icon.js draws the favicon again with the
// time, season and day or night of the page.

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { startChrome } = require("../test-browser.js");

const ICONS_DIR = path.join(__dirname, "..", "..", "public", "icons");
const ICON_PICTURE_FILE = path.join(__dirname, "..", "..", "src", "ui", "icon-picture.js");
const APP_ICON_LOOK = { clockText: "12:00", season: "summer", leftLight: "day", rightLight: "night" };
const ICON_SIZES = [
  { name: "icon-512.png", size: 512 },
  { name: "icon-192.png", size: 192 },
  { name: "apple-touch-icon.png", size: 180 },
  { name: "favicon-32.png", size: 32 },
];

// Runs in Chrome. Draws the picture on a canvas of the given size and returns it as a PNG data URL.
// Each pixel of the picture becomes a square of whole canvas pixels. When the size is not a multiple
// of 32, like 180, some squares are 1 pixel wider than others, so the edges stay sharp.
function drawPictureAsPng({ picture, size }) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gridSize = picture.length;
  for (let y = 0; y < gridSize; y++) {
    const top = Math.round((y * size) / gridSize);
    const bottom = Math.round(((y + 1) * size) / gridSize);
    for (let x = 0; x < gridSize; x++) {
      const left = Math.round((x * size) / gridSize);
      const right = Math.round(((x + 1) * size) / gridSize);
      ctx.fillStyle = picture[y][x];
      ctx.fillRect(left, top, right - left, bottom - top);
    }
  }
  return canvas.toDataURL("image/png");
}

async function main() {
  // The picture is an ES module, so this CommonJS file loads it with import().
  const { makeIconPicture } = await import(pathToFileURL(ICON_PICTURE_FILE).href);
  const picture = makeIconPicture(APP_ICON_LOOK);
  const browser = await startChrome();
  const page = await browser.newPage();
  for (const icon of ICON_SIZES) {
    const dataUrl = await page.evaluate(drawPictureAsPng, { picture: picture, size: icon.size });
    const pngBytes = Buffer.from(dataUrl.split(",")[1], "base64");
    fs.writeFileSync(path.join(ICONS_DIR, icon.name), pngBytes);
  }
  await browser.close();
  console.log("Icons in " + ICONS_DIR);
}

main();
