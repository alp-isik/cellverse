// The photo of the whole Earth of one day, from NASA GIBS (free, no key): the satellite NOAA-20 takes it each day, at about 13:30
// everywhere. It comes as 15 tiles, about 800 KB. Its holes are see-through, and the clean Earth shows there: the north in winter,
// where it is dark all day, and tiles that did not come.
// NASA forbids the browser to keep the tiles, so the page keeps them itself for the day (see openTileStore).

const LAYER = "VIIRS_NOAA20_CorrectedReflectance_TrueColor";
const LEVEL = 2;
const COLUMNS = 5;
const ROWS = 3;
const TILE_SIZE = 512;
// The tiles go over the edges of the map to the east and to the south: that part is not on the photo.
const WIDTH = 2560;
const HEIGHT = 1280;
const TILE_SECONDS = 60;
const MS_PER_DAY = 24 * 3600 * 1000;
// The last strip of a day lies over the Pacific, in this tile. It comes some hours after midnight UTC.
const LAST_TILE = { row: 1, column: 0 };
// The holes are looked for in cells of 16 x 16 pixels.
const CELL = 16;
// Red, green and blue together. The darkest sea has more.
const BLACK = 12;
// A photo fades out over this many cells before a hole.
const HOLE_FADE_CELLS = 4;
const STORE = "earth-photo ";
// The left edge of the photo is a day older than the right edge. Over this many pixels they go over into each other.
const SEAM = 32;

function getDayName(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

// The day before now in UTC, and the one before that.
export function getPhotoDays(now) {
  return [1, 2].map((days) => getDayName(now - days * MS_PER_DAY));
}

export function getTileAddress(day, { row, column }) {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/${LAYER}/default/${day}/250m/${LEVEL}/${row}/${column}.jpg`;
}

// The tiles of this day of the calendar. The ones of an older day go. null where the browser has no such store.
async function openTileStore(now) {
  try {
    const name = STORE + getDayName(now);
    const olds = (await caches.keys()).filter((key) => key.startsWith(STORE) && key !== name);
    await Promise.all(olds.map((old) => caches.delete(old)));
    return await caches.open(name);
  } catch {
    return null;
  }
}

// A tile as a picture, or null when it did not come.
async function readTile(store, address) {
  try {
    let answer = await store?.match(address);
    if (!answer) {
      answer = await fetch(address, {
        signal: AbortSignal.timeout(TILE_SECONDS * 1000),
        // A camera that somebody opens goes first.
        priority: "low",
      });
      if (!answer.ok) {
        return null;
      }
      // A full store must not stop the photo.
      await store?.put(address, answer.clone()).catch(() => {});
    }
    return await createImageBitmap(await answer.blob());
  } catch {
    return null;
  }
}

function makeCanvas(width, height) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  return [canvas, canvas.getContext("2d", { willReadFrequently: width < WIDTH })];
}

// Gives how much of the photo shows in each cell, from 0 to 1: nothing in and beside a hole, and softly more away from it.
// pixels: 4 bytes for each cell, as from getImageData. The map goes around from side to side.
export function getPhotoShares(pixels, width, height) {
  // How many cells the next hole is away: first along the rows, then down the columns, there and back.
  const away = new Float32Array(width * height);
  for (let i = 0; i < away.length; i++) {
    const light = pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2];
    away[i] = light < BLACK ? 0 : HOLE_FADE_CELLS + 1;
  }
  const come = (at, from) => (away[at] = Math.min(away[at], away[from] + 1));
  for (let row = 0; row < height; row++) {
    const start = row * width;
    for (let step = 1; step < 2 * width; step++) {
      come(start + (step % width), start + ((step - 1) % width));
      come(start + ((2 * width - step) % width), start + ((2 * width - step + 1) % width));
    }
  }
  for (let i = width; i < away.length; i++) {
    come(i, i - width);
    come(away.length - 1 - i, away.length - 1 - i + width);
  }
  return away.map((cells) => Math.min(1, Math.max(0, cells - 1) / HOLE_FADE_CELLS));
}

function readShares(picture, width, height) {
  const [, small] = makeCanvas(width, height);
  small.imageSmoothingQuality = "high";
  small.drawImage(picture, 0, 0, width, height);
  return getPhotoShares(small.getImageData(0, 0, width, height).data, width, height);
}

// A day is complete when its last strip is there.
function isComplete(tile) {
  return readShares(tile, TILE_SIZE / CELL, TILE_SIZE / CELL).every((share) => share > 0);
}

// Yesterday when it is complete, else the day before. A day that the store has already stays until midnight, so a visitor
// loads one photo a day.
async function pickDay(store, now) {
  const [yesterday, before] = getPhotoDays(now);
  if (await store?.match(getTileAddress(before, LAST_TILE))) {
    return before;
  }
  const tile = await readTile(store, getTileAddress(yesterday, LAST_TILE));
  return tile !== null && isComplete(tile) ? yesterday : before;
}

// Lays the edge of one side over the other one as in a mirror, half at the seam and then less, so both sides meet in the same
// picture.
function closeSeam(photo, picture) {
  const strips = [0, WIDTH - SEAM].map((x) => {
    const [strip, pen] = makeCanvas(SEAM, HEIGHT);
    pen.translate(SEAM, 0);
    pen.scale(-1, 1);
    pen.drawImage(picture, x, 0, SEAM, HEIGHT, 0, 0, SEAM, HEIGHT);
    pen.resetTransform();
    const fade =
      x === 0 ? pen.createLinearGradient(SEAM, 0, 0, 0) : pen.createLinearGradient(0, 0, SEAM, 0);
    fade.addColorStop(0, "rgb(0 0 0 / 0.5)");
    fade.addColorStop(1, "transparent");
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = fade;
    pen.fillRect(0, 0, SEAM, HEIGHT);
    return strip;
  });
  photo.drawImage(strips[0], WIDTH - SEAM, 0);
  photo.drawImage(strips[1], 0, 0);
}

function cutHoles(photo, picture) {
  const [width, height] = [WIDTH / CELL, HEIGHT / CELL];
  const [mask, pen] = makeCanvas(width, height);
  const cells = pen.createImageData(width, height);
  readShares(picture, width, height).forEach((share, i) => (cells.data[i * 4 + 3] = share * 255));
  pen.putImageData(cells, 0, 0);
  photo.globalCompositeOperation = "destination-in";
  photo.imageSmoothingQuality = "high";
  photo.drawImage(mask, 0, 0, WIDTH, HEIGHT);
}

// Gives { day, picture }: the day as "2026-12-23", and the photo on a canvas, see-through in its holes.
export async function loadEarthPhoto(now) {
  const store = await openTileStore(now);
  const day = await pickDay(store, now);
  const places = Array.from({ length: ROWS * COLUMNS }, (_, i) => ({
    row: Math.floor(i / COLUMNS),
    column: i % COLUMNS,
  }));
  const tiles = await Promise.all(places.map((at) => readTile(store, getTileAddress(day, at))));
  if (tiles.every((tile) => tile === null)) {
    throw new Error("NASA GIBS gave no photo of " + day);
  }
  const [picture, photo] = makeCanvas(WIDTH, HEIGHT);
  tiles.forEach((tile, i) => {
    if (tile !== null) {
      photo.drawImage(tile, places[i].column * TILE_SIZE, places[i].row * TILE_SIZE);
      tile.close();
    }
  });
  closeSeam(photo, picture);
  cutHoles(photo, picture);
  return { day, picture };
}
