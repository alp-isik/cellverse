// The cell view (src/cells/): the grid per cell size, the character of each cell, and the braille
// dots. The worked example is the one in the plan.

import { describe, expect, it } from "vitest";
import { getMode } from "../src/cells/character-sets.js";
import {
  getCharacterIndex,
  getGridSize,
  pickCharacters,
  shapeBrightness,
} from "../src/cells/cell-math.js";
import { getGlyphMasks } from "../src/cells/glyphs.js";

const CLASSIC = getMode("classic").characters;

describe("getGridSize", () => {
  it("has one cell per pixel at cell 1", () => {
    expect(getGridSize(640, 360, 1)).toEqual({ columns: 640, rows: 360 });
  });

  it("leaves out the last pixel column at cell 3", () => {
    expect(getGridSize(640, 360, 3)).toEqual({ columns: 213, rows: 120 });
  });

  it("has 80 x 45 cells at cell 8", () => {
    expect(getGridSize(640, 360, 8)).toEqual({ columns: 80, rows: 45 });
  });
});

describe("the character of a cell", () => {
  it("stretches 0.4 between 0.2 and 0.6 to 0.5, and takes the root: 0.707", () => {
    expect(shapeBrightness(0.4, 0.2, 0.6)).toBeCloseTo(0.707, 3);
  });

  it("picks # in Classic for that cell (index 7)", () => {
    const index = getCharacterIndex(shapeBrightness(0.4, 0.2, 0.6), CLASSIC.length);
    expect(index).toBe(7);
    expect(CLASSIC[index]).toBe("#");
  });

  it("gives the darkest cell a space and the brightest cell the last character", () => {
    // 3 grey cells of brightness 0.2, 0.4 and 0.6 (51, 102 and 153 of 255), as R, G, B, A.
    const pixels = new Uint8ClampedArray([51, 51, 51, 255, 102, 102, 102, 255, 153, 153, 153, 255]);
    const indexes = new Uint8Array(3);
    const shaped = new Float32Array(3);
    pickCharacters(pixels, 3, CLASSIC.length, indexes, shaped);
    expect([...indexes].map((index) => CLASSIC[index])).toEqual([" ", "#", "@"]);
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
