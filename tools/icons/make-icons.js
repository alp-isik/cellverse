// Makes the icons of the app in public/icons/ from the stamp in stamp.svg:
//   node tools/icons/make-icons.js
// Chrome draws the stamp once at a big size, and makes it smaller for each icon. Vite copies public/ next to the built page.

const fs = require("fs");
const path = require("path");
const { startChrome } = require("../test-browser.js");

const ICONS_DIR = path.join(__dirname, "..", "..", "public", "icons");
// The blue around the globe on the stamp.
const NIGHT_BLUE = "#0d1838";
// width: how much of the icon the stamp takes. A phone cuts the corners of an icon, so there the stamp is smaller, on a full
// ground of blue. iOS makes corners with nothing in them black. Android can cut a maskable icon to a circle of 80 % of its
// width, and a square in that circle is 56 % wide.
const ICONS = [
  { name: "icon-512.png", size: 512, width: 1 },
  { name: "icon-192.png", size: 192, width: 1 },
  { name: "favicon-32.png", size: 32, width: 1 },
  { name: "apple-touch-icon.png", size: 180, width: 0.8, ground: NIGHT_BLUE },
  { name: "icon-maskable-512.png", size: 512, width: 0.56, ground: NIGHT_BLUE },
];
const BIG_SIZE = 1024;

// Runs in Chrome. Draws the big picture of the stamp on a canvas, and returns it as the text of a PNG.
async function drawIcon({ stamp, icon }) {
  const image = new Image();
  image.src = `data:image/png;base64,${stamp}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = icon.size;
  canvas.height = icon.size;
  const ctx = canvas.getContext("2d");
  if (icon.ground !== undefined) {
    ctx.fillStyle = icon.ground;
    ctx.fillRect(0, 0, icon.size, icon.size);
  }
  const width = Math.round(icon.size * icon.width);
  const start = (icon.size - width) / 2;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, start, start, width, width);
  return canvas.toDataURL("image/png").split(",")[1];
}

async function main() {
  const browser = await startChrome();
  const page = await browser.newPage({ viewport: { width: BIG_SIZE, height: BIG_SIZE } });
  // The SVG as a page of its own, because only there it loads the picture of the globe.
  await page.goto("file:///" + path.join(__dirname, "stamp.svg"));
  const stamp = (await page.screenshot({ omitBackground: true })).toString("base64");
  await page.goto("about:blank");
  for (const icon of ICONS) {
    const png = await page.evaluate(drawIcon, { stamp, icon });
    fs.writeFileSync(path.join(ICONS_DIR, icon.name), Buffer.from(png, "base64"));
  }
  await browser.close();
  console.log("Icons in " + ICONS_DIR);
}

main();
