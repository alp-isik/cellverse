// The land at the shown place: how far the sea, a lake and a big river are, how hilly it is, and how
// high. The facts come from small files next to the page (public/land/), one for
// each block of 10 x 10 degrees, built once by tools/land/build-land.py from public data. So the page
// asks no outside service, and the answer is the same every time.
// Each file is a greyscale PNG of 200 x 1000 pixels: 5 layers of 200 x 200 cells of 0.05 degrees,
// in the order of LAYERS. Row 0 of a layer is the north edge of the block.

import { readSavedJson } from "../../core/checks.js";
import { getTestValue } from "../../core/test-values.js";
import { SEA_SEARCH_KM, getOsmWaterAt } from "./osm-water.js";

// The layers of a block file, from the top (see tools/land/build-land.py).
const LAYERS = ["sea", "lake", "river", "relief", "height"];
const BLOCK_DEGREES = 10;
const CELL_DEGREES = 0.05;
const CELLS_PER_BLOCK = BLOCK_DEGREES / CELL_DEGREES;
// The distances are in steps of a quarter km. FAR means farther than 50 km, or not known.
const KM_STEP = 0.25;
const FAR = 255;
const RELIEF_STEP_M = 10;
const HEIGHT_STEP_M = 20;

// The version of the built files. A new build with other numbers gets a new version, so the facts saved
// in the browser are asked again.
const LAND_VERSION = 1;
const SAVED_LAND_KEY_START = "pixel-window land ";
// After a failed request, the block is asked again after this many seconds.
const RETRY_SECONDS = 60;

// For testing: ?land=flat (like Berlin, no water near), ?land=hills (like Ås, by a lake), ?land=steep
// (like Bergen, by the sea) or ?land=river (like Cologne, by the Rhine), as the bytes of their cells
// (see makeLandFacts). The screenshot tool has no network, so it uses these. The sea of hills is 12 km
// away, not the 8 km of Ås, so it stays inland also for a big city (see BIG_CITY_SEA_KM).
const TEST_LANDS = {
  flat: [255, 45, 255, 3, 2],
  hills: [48, 0, 85, 16, 5],
  steep: [7, 18, 255, 61, 6],
  river: [255, 40, 2, 8, 3],
};

// The cells of each block, by its name: the layers as arrays of bytes, "sea" for a block with no file
// (only sea), "asking" while the request runs, or the time of a failed request.
const blockByName = {};
// The facts of each place, by its key, once they are known.
const landByPlace = {};

// The name of the block of a place, by its south west corner, like "N50E010" or "S10W080".
export function getBlockName(latitude, longitude) {
  const south = Math.floor(latitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const west = Math.floor(longitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const northSouth = south >= 0 ? "N" : "S";
  const eastWest = west >= 0 ? "E" : "W";
  return northSouth + String(Math.abs(south)).padStart(2, "0") + eastWest + String(Math.abs(west)).padStart(3, "0");
}

// The row and column of the place's cell in its block. Row 0 is the north edge.
export function getCellOfPlace(latitude, longitude) {
  const south = Math.floor(latitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const west = Math.floor(longitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const row = Math.min(CELLS_PER_BLOCK - 1, Math.floor((south + BLOCK_DEGREES - latitude) / CELL_DEGREES));
  const column = Math.min(CELLS_PER_BLOCK - 1, Math.floor((longitude - west) / CELL_DEGREES));
  return { row, column };
}

// A distance in km from its byte, or Infinity for FAR.
function toKm(value) {
  if (value === FAR) {
    return Infinity;
  }
  return value * KM_STEP;
}

// The facts of a cell from the bytes of its 5 layers (see LAYERS): { seaKm, lakeKm, riverKm, reliefM, heightM }.
export function makeLandFacts(values) {
  const [sea, lake, river, relief, height] = values;
  return {
    seaKm: toKm(sea),
    lakeKm: toKm(lake),
    riverKm: toKm(river),
    reliefM: relief * RELIEF_STEP_M,
    heightM: height * HEIGHT_STEP_M,
  };
}

// How tall the mountains stand at a place, as a share of their full height: low hills on flat land,
// the full mountains where the land is steep. The relief is the highest minus the lowest point within
// about 9 km. Berlin (30 m) gets low hills hidden behind the far forest, Ås (160 m) a bit more than
// half, and Oslo (420 m) and Bergen (610 m) the full mountains.
const FLAT_RELIEF_M = 40;
const STEEP_RELIEF_M = 300;
const FLAT_MOUNTAIN_SHARE = 0.2;

// The share of the full mountain height for the land facts of a place (see makeLandFacts). While the
// facts are not known (null), the mountains keep their full height.
export function getMountainShare(land) {
  if (land === null) {
    return 1;
  }
  const steepness = (land.reliefM - FLAT_RELIEF_M) / (STEEP_RELIEF_M - FLAT_RELIEF_M);
  const share = FLAT_MOUNTAIN_SHARE + (1 - FLAT_MOUNTAIN_SHARE) * Math.min(Math.max(steepness, 0), 1);
  // Rounded to hundredths, so the cache key stays short (see canvas.js).
  return Math.round(share * 100) / 100;
}

// The kind of water a place stands by, as far as a scene can show it: "sea", "lake", "river" or
// "none". The sea comes first, then a lake, then a big river. null while the facts are not known.
// A lake or a river shows in a small town only when it is really close: within SMALL_PLACE_WATER_KM
// of the place. A big city spreads further, so there it counts within BIG_CITY_WATER_KM (Alp,
// 2026-11-25). The sea counts within SEA_KM of a small place and BIG_CITY_SEA_KM of a big city: the
// geocoder puts a big city in its middle, which can be far from its own coast (Singapore: 5.5 km).
// When a lake and a river are both near, the river wins if it is at most RIVER_TIE_KM further away:
// in a city, parts of a river are often mapped as plain water, like the Spree in Berlin.
const SEA_KM = 5;
const BIG_CITY_SEA_KM = 10;
const SMALL_PLACE_WATER_KM = 1;
const BIG_CITY_WATER_KM = 2;
const RIVER_TIE_KM = 0.1;

export function getWaterKind(land, isBigPlace) {
  if (land === null) {
    return null;
  }
  let waterKm = SMALL_PLACE_WATER_KM;
  let seaKm = SEA_KM;
  if (isBigPlace) {
    waterKm = BIG_CITY_WATER_KM;
    seaKm = BIG_CITY_SEA_KM;
  }
  if (land.seaKm <= seaKm) {
    return "sea";
  }
  const hasLake = land.lakeKm <= waterKm;
  const hasRiver = land.riverKm <= waterKm;
  if (hasRiver && (!hasLake || land.riverKm <= land.lakeKm + RIVER_TIE_KM)) {
    return "river";
  }
  if (hasLake) {
    return "lake";
  }
  return "none";
}

// The facts of open sea, for a place in a block with no file.
const OPEN_SEA_FACTS = makeLandFacts([0, FAR, FAR, 0, 0]);

// Reads a block file into one array of bytes per layer. The PNG is grey, so red, green and blue are
// the same, and the red value is the byte.
async function readBlockFile(response) {
  const picture = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(picture, 0, 0);
  const pixels = context.getImageData(0, 0, picture.width, picture.height).data;
  const cellCount = CELLS_PER_BLOCK * CELLS_PER_BLOCK;
  return LAYERS.map((name, layer) => {
    const bytes = new Uint8Array(cellCount);
    for (let cell = 0; cell < cellCount; cell++) {
      bytes[cell] = pixels[(layer * cellCount + cell) * 4];
    }
    return bytes;
  });
}

async function askForBlock(name) {
  blockByName[name] = "asking";
  try {
    const response = await fetch("land/" + name + ".png");
    if (response.status === 404) {
      blockByName[name] = "sea";
      return;
    }
    if (!response.ok) {
      blockByName[name] = Date.now();
      return;
    }
    blockByName[name] = await readBlockFile(response);
  } catch {
    // No network, or a broken file. The page asks again soon.
    blockByName[name] = Date.now();
  }
}

// The place is rounded to 2 decimals, like the climate (see climate.js).
function getPlaceKey(latitude, longitude) {
  return latitude.toFixed(2) + "," + longitude.toFixed(2);
}

// True for the bytes of the 5 layers of a cell, saved with this version of the files.
function isSavedLand(saved) {
  if (
    saved?.version === LAND_VERSION &&
    Array.isArray(saved.values) &&
    saved.values.length === LAYERS.length &&
    saved.values.every((value) => Number.isInteger(value))
  ) {
    return true;
  }
  return false;
}

function readSavedLand(key) {
  const saved = readSavedJson(SAVED_LAND_KEY_START + key, isSavedLand);
  if (saved === null) {
    return null;
  }
  return makeLandFacts(saved.values);
}

function saveLand(key, values) {
  try {
    localStorage.setItem(SAVED_LAND_KEY_START + key, JSON.stringify({ version: LAND_VERSION, values }));
  } catch {
    // Not saved. The page reads the block again on the next visit.
  }
}

// Returns the facts of the land at the place (see makeLandFacts), or null while they are not known.
// The first call for a place starts reading its block, so the page asks again by itself.
export function getLandAt(latitude, longitude) {
  const testLand = getTestValue("land");
  if (Object.hasOwn(TEST_LANDS, testLand)) {
    return makeLandFacts(TEST_LANDS[testLand]);
  }
  const gridLand = getGridLandAt(latitude, longitude);
  if (gridLand === null) {
    return null;
  }
  return addOsmWater(gridLand, getOsmWaterAt(latitude, longitude));
}

// When OpenStreetMap has answered for the exact place (see osm-water.js, null until then), its
// distances to the sea, a lake and a big river replace the grid's. Until then no lake or river
// counts: the grid measures from the middle of a cell of about 5 km, and the place can be 3 km from
// there, so it cannot tell if a lake is within the 1 or 2 km of getWaterKind. The sea counts within
// 5 km, so the grid's sea stays.
export function addOsmWater(gridLand, osmWater) {
  if (osmWater === null) {
    return { ...gridLand, lakeKm: Infinity, riverKm: Infinity };
  }
  // OpenStreetMap looks for the coast only within SEA_SEARCH_KM. No coast there means further away,
  // so then the grid tells how far, but never nearer than the search reached.
  let seaKm = osmWater.seaKm;
  if (seaKm === Infinity) {
    seaKm = Math.max(gridLand.seaKm, SEA_SEARCH_KM);
  }
  return { ...gridLand, ...osmWater, seaKm: seaKm };
}

// The facts of the grid cell of the place, or null while its block is not read.
function getGridLandAt(latitude, longitude) {
  const key = getPlaceKey(latitude, longitude);
  if (landByPlace[key] !== undefined) {
    return landByPlace[key];
  }
  const saved = readSavedLand(key);
  if (saved !== null) {
    landByPlace[key] = saved;
    return saved;
  }

  const name = getBlockName(latitude, longitude);
  const block = blockByName[name];
  if (block === "sea") {
    landByPlace[key] = OPEN_SEA_FACTS;
    return OPEN_SEA_FACTS;
  }
  if (Array.isArray(block)) {
    const { row, column } = getCellOfPlace(latitude, longitude);
    const values = block.map((layer) => layer[row * CELLS_PER_BLOCK + column]);
    saveLand(key, values);
    landByPlace[key] = makeLandFacts(values);
    return landByPlace[key];
  }
  const isFailedLongAgo = typeof block === "number" && Date.now() - block > RETRY_SECONDS * 1000;
  if (block === undefined || isFailedLongAgo) {
    askForBlock(name);
  }
  return null;
}
