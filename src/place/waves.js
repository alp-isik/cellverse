// How open the sea is at the shown place: a fjord, a bay, a strait and an inner sea have small waves, and only the coast of an
// ocean has big ones. The facts come from small files next to the page (public/waves/, see block-files.js), built once by
// tools/land/build-waves.py from the map of all coasts. Each file is a greyscale PNG of 200 x 200 cells of 0.05 degrees.

import { getTestValue } from "../core/test-values.js";
import { NO_FILE, getBlockName, makeBlockReader } from "./block-files.js";
import { getCellOfPlace } from "./land.js";

const CELLS_PER_BLOCK = 200;
const MOST = 255;
// An island that is too small for the map: waves, but not the biggest ones.
const NOT_ON_THE_MAP = 0.5;

const getWavesBlock = makeBlockReader("waves");

// From 0 (no wind over open water) to 1 (an ocean), or null while the file is on its way. ?waves=0.1 in the address gives a
// test value.
export function getOpenSeaAt(latitude, longitude) {
  const testValue = getTestValue("waves");
  if (testValue !== null && testValue !== "" && Number.isFinite(Number(testValue))) {
    return Math.min(1, Math.max(0, Number(testValue)));
  }
  const block = getWavesBlock(getBlockName(latitude, longitude));
  if (block === null) {
    return null;
  }
  if (block === NO_FILE) {
    return NOT_ON_THE_MAP;
  }
  const { row, column } = getCellOfPlace(latitude, longitude);
  return block[row * CELLS_PER_BLOCK + column] / MOST || NOT_ON_THE_MAP;
}
