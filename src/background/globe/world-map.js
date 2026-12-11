// The world map of the Globe view: sea, big lakes and land with its height, in cells of 0.25 degrees.
// tools/globe/build-world-map.py builds it once from the land files (public/land/), so the page asks
// no outside service. The page reads it the first time the globe shows.

const MAP_WIDTH = 1440;
const MAP_HEIGHT = 720;
const CELLS_PER_DEGREE = 4;
// The values of the cells (see build-world-map.py).
export const SEA = 0;
export const LAKE = 1;
export const FIRST_LAND = 2;
export const HEIGHT_STEP_M = 25;
// After a failed request, the map is asked again after this many seconds.
const RETRY_SECONDS = 60;

// The cells as bytes, row 0 at the north pole and column 0 at 180 degrees west. null while the map
// is not read yet.
let cells = null;
let isAsking = false;
let lastFailTime = -Infinity;

// Reads the map file. The PNG is grey, so the red value is the byte.
async function readMap() {
  isAsking = true;
  try {
    const response = await fetch("globe/world-map.png");
    if (!response.ok) {
      throw new Error("The world map gave " + response.status);
    }
    const picture = await createImageBitmap(await response.blob());
    const canvas = document.createElement("canvas");
    canvas.width = picture.width;
    canvas.height = picture.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(picture, 0, 0);
    const pixels = context.getImageData(0, 0, MAP_WIDTH, MAP_HEIGHT).data;
    const bytes = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
    for (let cell = 0; cell < bytes.length; cell++) {
      bytes[cell] = pixels[cell * 4];
    }
    cells = bytes;
  } catch (error) {
    console.warn("The world map could not be read:", error);
    lastFailTime = performance.now();
  }
  isAsking = false;
}

// The cells of the map, or null while they are not read yet. The first call starts the request.
export function getWorldMapCells() {
  const canAskAgain = performance.now() - lastFailTime > RETRY_SECONDS * 1000;
  if (cells === null && !isAsking && canAskAgain) {
    readMap();
  }
  return cells;
}

// The index of the map cell at a point of the Earth. The longitude is from -180 up to 180.
export function getMapIndex(latitude, longitude) {
  const row = Math.min(MAP_HEIGHT - 1, Math.max(0, Math.floor((90 - latitude) * CELLS_PER_DEGREE)));
  const column = Math.min(MAP_WIDTH - 1, Math.floor((longitude + 180) * CELLS_PER_DEGREE));
  return row * MAP_WIDTH + column;
}
