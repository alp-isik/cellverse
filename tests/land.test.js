// @vitest-environment jsdom
// The land facts of a place: which block file and cell hold it, and what the bytes mean.

import { describe, expect, it } from "vitest";
import { getBlockName } from "../src/place/block-files.js";
import {
  addOsmWater,
  getCellOfPlace,
  getMountainShare,
  getWaterKind,
  makeLandFacts,
} from "../src/place/land.js";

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

describe("getWaterKind", () => {
  // The bytes are quarter km: 20 is 5 km, 8 is 2 km, 4 is 1 km, 255 is far.
  it("puts the sea first, then a lake, then a big river", () => {
    expect(getWaterKind(makeLandFacts([20, 0, 0, 0, 0]), false)).toBe("sea");
    expect(getWaterKind(makeLandFacts([21, 4, 255, 0, 0]), false)).toBe("lake");
    expect(getWaterKind(makeLandFacts([21, 5, 4, 0, 0]), false)).toBe("river");
  });

  it("counts a lake within 1 km in a small town, and within 2 km in a big city", () => {
    const lakeAt2Km = makeLandFacts([255, 8, 255, 0, 0]);
    expect(getWaterKind(lakeAt2Km, false)).toBe("none");
    expect(getWaterKind(lakeAt2Km, true)).toBe("lake");
  });

  // Singapore: the geocoder's point is 5.5 km from the sea, but the city reaches the coast.
  it("counts the sea within 10 km of a big city, and within 5 km of a small place", () => {
    const seaAt5AndAHalfKm = makeLandFacts([22, 255, 255, 0, 0]);
    expect(getWaterKind(seaAt5AndAHalfKm, true)).toBe("sea");
    expect(getWaterKind(seaAt5AndAHalfKm, false)).toBe("none");
    expect(getWaterKind(makeLandFacts([44, 255, 255, 0, 0]), true)).toBe("none");
  });

  it("picks the river when a lake is about as close, like the Spree mapped as plain water", () => {
    const berlin = { seaKm: Infinity, lakeKm: 0.19, riverKm: 0.21 };
    const hamar = { seaKm: Infinity, lakeKm: 0.11, riverKm: 2.2 };
    expect(getWaterKind(berlin, true)).toBe("river");
    expect(getWaterKind(hamar, false)).toBe("lake");
  });

  it("gives none where no water is near", () => {
    expect(getWaterKind(makeLandFacts([255, 45, 255, 3, 2]), true)).toBe("none");
  });

  it("gives null while the land is not known", () => {
    expect(getWaterKind(null, false)).toBe(null);
  });
});

describe("addOsmWater", () => {
  // The grid cell of Ås holds a part of a lake (0 km), but the town is 2.75 km from it (OpenStreetMap).
  const asGrid = makeLandFacts([32, 0, 85, 16, 5]);
  const asOsm = { seaKm: 8.4, lakeKm: 2.75, riverKm: Infinity };

  it("shows no lake while OpenStreetMap has not answered, as the grid cannot tell 1 km", () => {
    expect(getWaterKind(addOsmWater(asGrid, null), false)).toBe("none");
  });

  it("uses the answer of OpenStreetMap when it has come", () => {
    expect(getWaterKind(addOsmWater(asGrid, asOsm), false)).toBe("none");
    const hamarOsm = { seaKm: Infinity, lakeKm: 0.11, riverKm: 2.2 };
    expect(getWaterKind(addOsmWater(asGrid, hamarOsm), false)).toBe("lake");
  });

  // OpenStreetMap looks for the coast only within 6 km, so "none" there means "further than 6 km".
  it("keeps a big city by the sea when the coast is past the OpenStreetMap search", () => {
    const singaporeGrid = makeLandFacts([22, 255, 255, 0, 0]);
    const noWaterNear = { seaKm: Infinity, lakeKm: Infinity, riverKm: Infinity };
    expect(getWaterKind(addOsmWater(singaporeGrid, noWaterNear), true)).toBe("sea");
    expect(getWaterKind(addOsmWater(singaporeGrid, noWaterNear), false)).toBe("none");
  });

  it("keeps the sea of the grid while OpenStreetMap has not answered", () => {
    expect(getWaterKind(addOsmWater(makeLandFacts([7, 18, 255, 61, 6]), null), false)).toBe("sea");
  });

  it("keeps the mountains of the grid", () => {
    expect(addOsmWater(asGrid, asOsm).reliefM).toBe(160);
  });
});
