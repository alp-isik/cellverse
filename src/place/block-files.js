// The facts of the world in small files next to the page, one for each block of 10 x 10 degrees: the
// land in public/land/ (see land.js) and the climate in public/climate/ (see climate-grid.js). Each one
// is a greyscale PNG with one byte per value.

import { readGreyPngBytes } from "../core/grey-png.js";
import { isTimeToAskAgain } from "../core/retry-wait.js";

const BLOCK_DEGREES = 10;
// The page gives up on a file after this many seconds. On a slow phone it shares the line with the art.
const FILE_SECONDS = 60;

// The answer for a block with no file. A block that is only sea has none.
export const NO_FILE = "no file";

// The north west corner of the block of a place, in degrees. Row 0 of a file is its north edge.
export function getBlockCorner(latitude, longitude) {
  return {
    north: Math.floor(latitude / BLOCK_DEGREES) * BLOCK_DEGREES + BLOCK_DEGREES,
    west: Math.floor(longitude / BLOCK_DEGREES) * BLOCK_DEGREES,
  };
}

// The name of the block of a place, by its south west corner, like "N50E010" or "S10W080".
export function getBlockName(latitude, longitude) {
  const { north, west } = getBlockCorner(latitude, longitude);
  const south = north - BLOCK_DEGREES;
  const northSouth = south >= 0 ? "N" : "S";
  const eastWest = west >= 0 ? "E" : "W";
  return (
    northSouth +
    String(Math.abs(south)).padStart(2, "0") +
    eastWest +
    String(Math.abs(west)).padStart(3, "0")
  );
}

// Returns a function that gives the bytes of a block's file in the folder, by the name of the block:
// NO_FILE when there is none, or null while it is not read. The first call for a block starts the
// request, so the page asks again by itself.
export function makeBlockReader(folder) {
  // Of each block: its bytes, NO_FILE, "asking" while the request runs, or { failedAt, failures } after a failed one.
  const blocks = {};

  async function askForBlock(name) {
    const failures = blocks[name]?.failures ?? 0;
    const rememberFailure = () => {
      blocks[name] = { failedAt: Date.now(), failures: failures + 1 };
    };
    blocks[name] = "asking";
    try {
      const response = await fetch(folder + "/" + name + ".png", {
        signal: AbortSignal.timeout(FILE_SECONDS * 1000),
      });
      if (response.status === 404) {
        blocks[name] = NO_FILE;
        return;
      }
      if (!response.ok) {
        rememberFailure();
        return;
      }
      blocks[name] = await readGreyPngBytes(response);
    } catch {
      // No network, or a broken file.
      rememberFailure();
    }
  }

  return (name) => {
    const block = blocks[name];
    if (block === NO_FILE || block instanceof Uint8Array) {
      return block;
    }
    if (block === undefined || (block !== "asking" && isTimeToAskAgain(block))) {
      askForBlock(name);
    }
    return null;
  };
}
