// The world map of the Globe view: sea, big lakes and land with its height, in cells of 0.25 degrees.
// tools/globe/build-world-map.py builds it once from the land files (public/land/), so the page asks
// no outside service. The page reads it the first time the globe shows.

import { readGreyPngBytes } from "../../core/grey-png.js";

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
// The page gives up on an answer after this many seconds.
const FILE_SECONDS = 60;

// The cells as bytes, row 0 at the north pole and column 0 at 180 degrees west. null while the map
// is not read yet.
let cells = null;
// The city lights of the night side (see city-lights.js). Only this globe needs them, so they load with its map.
let cityLights = [];
// The request that runs now, or null.
let reading = null;
let lastFailTime = -Infinity;

async function readMap() {
  try {
    const response = await fetch("globe/world-map.png", {
      signal: AbortSignal.timeout(FILE_SECONDS * 1000),
    });
    if (!response.ok) {
      throw new Error("The world map gave " + response.status);
    }
    const [bytes, { CITY_LIGHTS }] = await Promise.all([
      readGreyPngBytes(response),
      import("./city-lights.js"),
    ]);
    cells = bytes;
    cityLights = CITY_LIGHTS;
  } catch (error) {
    console.warn("The world map could not be read:", error);
    lastFailTime = performance.now();
  }
  reading = null;
}

// The cells of the map, or null while they are not read yet. The first call starts the request.
export function getWorldMapCells() {
  const canAskAgain = performance.now() - lastFailTime > RETRY_SECONDS * 1000;
  if (cells === null && reading === null && canAskAgain) {
    reading = readMap();
  }
  return cells;
}

export function getCityLights() {
  return cityLights;
}

// Starts the request if needed, and waits until the map is read or the request failed. For the tools,
// which draw the globe once the map is there.
export async function waitForWorldMap() {
  getWorldMapCells();
  if (reading !== null) {
    await reading;
  }
}

// The index of the map cell at a point of the Earth. The longitude is from -180 up to 180.
export function getMapIndex(latitude, longitude) {
  const row = Math.min(MAP_HEIGHT - 1, Math.max(0, Math.floor((90 - latitude) * CELLS_PER_DEGREE)));
  const column = Math.min(MAP_WIDTH - 1, Math.floor((longitude + 180) * CELLS_PER_DEGREE));
  return row * MAP_WIDTH + column;
}
