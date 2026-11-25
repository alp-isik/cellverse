// The land facts of a place: which block file and cell hold it, and what the bytes mean.

import { describe, expect, it } from "vitest";
import { getBlockName, getCellOfPlace, getMountainShare, makeLandFacts } from "../src/background/world/land.js";

describe("getBlockName", () => {
  it("names a block by its south west corner", () => {
    expect(getBlockName(59.66, 10.79)).toBe("N50E010");
    expect(getBlockName(-33.87, 151.21)).toBe("S40E150");
    expect(getBlockName(40.71, -74.01)).toBe("N40W080");
    expect(getBlockName(1.35, 103.82)).toBe("N00E100");
  });
});

describe("getCellOfPlace", () => {
  it("counts the rows from the north edge of the block, in cells of 0.05 degrees", () => {
    // Ås: 0.34 degrees below the north edge at 60 N, and 0.79 degrees east of 10 E.
    expect(getCellOfPlace(59.66, 10.79)).toEqual({ row: 6, column: 15 });
  });

  it("keeps a place on the north edge in the block", () => {
    expect(getCellOfPlace(50, 10)).toEqual({ row: 199, column: 0 });
  });
});

describe("makeLandFacts", () => {
  it("turns the bytes into km and m", () => {
    const facts = makeLandFacts([24, 4, 255, 18, 5]);
    expect(facts).toEqual({ seaKm: 6, lakeKm: 1, riverKm: Infinity, reliefM: 180, heightM: 100 });
  });
});

describe("getMountainShare", () => {
  it("gives low hills on flat land and the full mountains on steep land", () => {
    expect(getMountainShare(makeLandFacts([0, 0, 0, 3, 2]))).toBe(0.2);
    expect(getMountainShare(makeLandFacts([0, 0, 0, 61, 6]))).toBe(1);
    expect(getMountainShare(makeLandFacts([0, 0, 0, 177, 88]))).toBe(1);
  });

  it("grows evenly in between", () => {
    // Ås: 160 m of relief.
    expect(getMountainShare(makeLandFacts([32, 0, 85, 16, 5]))).toBe(0.57);
  });

  it("keeps the full mountains while the land is not known", () => {
    expect(getMountainShare(null)).toBe(1);
  });
});
