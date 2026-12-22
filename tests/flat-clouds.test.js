// The painted clouds of the lake for a screen without a graphics card.

import { describe, expect, it } from "vitest";
import { makeFlatClouds } from "../src/painted/engine/flat-clouds.js";
import { makeGrid } from "../src/painted/engine/grid.js";

const PIECES = new Proxy(
  {},
  { get: () => ({ width: 4, height: 2, colors: new Array(8).fill(1) }) },
);
const FAIR = { lowSun: 0, amount: 0.5 };
const CLEAR = { lowSun: 0, amount: 0 };
const SHIFTS = { clouds: 0 };

describe("makeFlatClouds", () => {
  it("gives a first picture also under a clear sky, with no cloud in it", () => {
    const clouds = makeFlatClouds(PIECES, makeGrid("pixel"), 176);
    expect(clouds.draw(0, CLEAR, SHIFTS)).toBe(true);
    expect(clouds.field.some((number) => number > 0)).toBe(false);
    expect(clouds.draw(1, CLEAR, SHIFTS)).toBe(false);
  });

  it("draws clouds on a fair day", () => {
    const clouds = makeFlatClouds(PIECES, makeGrid("pixel"), 176);
    clouds.draw(0, FAIR, SHIFTS);
    expect(clouds.field.some((number) => number > 0)).toBe(true);
  });
});
