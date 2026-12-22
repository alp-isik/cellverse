// The facts of the world in small files next to the page, one for each block of 10 x 10 degrees: the
// land in public/land/ (see land.js) and the climate in public/climate/ (see climate-grid.js). Each one
// is a greyscale PNG with one byte per value.

import { readGreyPngBytes } from "../core/grey-png.js";

const BLOCK_DEGREES = 10;
// After a failed request, a file is asked again after this many seconds.
const RETRY_SECONDS = 60;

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
  // Of each block: its bytes, NO_FILE, "asking" while the request runs, or the time of a failed request.
  const blocks = {};

  async function askForBlock(name) {
    blocks[name] = "asking";
    try {
      const response = await fetch(folder + "/" + name + ".png");
      if (response.status === 404) {
        blocks[name] = NO_FILE;
        return;
      }
      if (!response.ok) {
        blocks[name] = Date.now();
        return;
      }
      blocks[name] = await readGreyPngBytes(response);
    } catch {
      // No network, or a broken file.
      blocks[name] = Date.now();
    }
  }

  return (name) => {
    const block = blocks[name];
    if (block === NO_FILE || block instanceof Uint8Array) {
      return block;
    }
    const isFailedLongAgo = typeof block === "number" && Date.now() - block > RETRY_SECONDS * 1000;
    if (block === undefined || isFailedLongAgo) {
      askForBlock(name);
    }
    return null;
  };
}
