// The cell view (src/cells/): the grid per cell size, the character of each cell by the ink it
// has, and the braille dots.

import { describe, expect, it } from "vitest";
import {
  getGridSize,
  getInkShares,
  makeLevelTable,
  pickCharacters,
} from "../src/cells/cell-math.js";
import { getGlyphMasks } from "../src/cells/glyphs.js";

describe("getGridSize", () => {
  it("has one cell per pixel at cell 1", () => {
    expect(getGridSize(640, 360, 1)).toEqual({ columns: 640, rows: 360 });
  });

  it("leaves out the last pixel column at cell 3", () => {
    expect(getGridSize(640, 360, 3)).toEqual({ columns: 213, rows: 120 });
  });
});

describe("the character of a cell", () => {
  // 4 characters with no ink, a tenth, half, and all of the ink of the fullest one.
  const LEVELS = makeLevelTable([0, 0.04, 0.2, 0.4]);

  it("picks the character whose ink matches the brightness", () => {
    expect(LEVELS[0]).toBe(0);
    expect(LEVELS[26]).toBe(1);
    expect(LEVELS[128]).toBe(2);
    expect(LEVELS[255]).toBe(3);
  });

  it("gives a black cell a space and a white cell the fullest character", () => {
    // A black and a white cell, as R, G, B, A.
    const pixels = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]);
    const indexes = new Uint8Array(2);
    pickCharacters(pixels, 2, LEVELS, indexes);
    expect([...indexes]).toEqual([0, 3]);
  });

  it("keeps the character of a cell when only another cell gets darker", () => {
    // Cell 0 stays grey. Cell 1, the darkest of the frame, gets darker, like a walker in dark clothes.
    const before = new Uint8ClampedArray([128, 128, 128, 255, 60, 60, 60, 255]);
    const after = new Uint8ClampedArray([128, 128, 128, 255, 30, 30, 30, 255]);
    const indexes = new Uint8Array(2);
    pickCharacters(before, 2, LEVELS, indexes);
    const greyBefore = indexes[0];
    pickCharacters(after, 2, LEVELS, indexes);
    expect(indexes[0]).toBe(greyBefore);
  });

  it("measures the ink of each character mask", () => {
    const [space, fullBraille] = getGlyphMasks(" ⣿", 8);
    expect(getInkShares([space, fullBraille])).toEqual([0, 8 / 64]);
  });
});

describe("the braille dots", () => {
  function getInkedPixels(mask, size) {
    const inked = [];
    mask.forEach((bits, i) => {
      if (bits !== 0) {
        inked.push({ x: i % size, y: Math.floor(i / size) });
      }
    });
    return inked;
  }

  it("draws all 8 dots of ⣿ as 8 separate pixels in a cell of 8", () => {
    const [, fullMask] = getGlyphMasks(" ⣿", 8);
    expect(getInkedPixels(fullMask, 8)).toHaveLength(8);
  });

  it("draws the one dot of ⠁ in the top left", () => {
    const [, oneDotMask] = getGlyphMasks(" ⠁", 8);
    const inked = getInkedPixels(oneDotMask, 8);
    expect(inked).toHaveLength(1);
    expect(inked[0].x).toBeLessThan(4);
    expect(inked[0].y).toBeLessThan(2);
  });
});
