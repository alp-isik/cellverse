// The photo of the Earth of one day: which day it is, and what shows around its holes.

import { afterEach, describe, expect, test, vi } from "vitest";
import {
  getPhotoDays,
  getPhotoShares,
  getTileAddress,
  loadEarthPhoto,
} from "../src/data/earth-photo.js";

afterEach(() => vi.unstubAllGlobals());

// A photo of grey cells, black where holes says so.
function makePixels(width, height, holes) {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(90);
  for (const [column, row] of holes) {
    pixels.fill(0, (row * width + column) * 4, (row * width + column) * 4 + 3);
  }
  return pixels;
}

describe("the photo of the Earth", () => {
  test("is of yesterday in UTC, or of the day before", () => {
    expect(getPhotoDays(Date.parse("2027-01-01T00:30:00Z"))).toEqual(["2026-12-31", "2026-12-30"]);
  });

  test("comes from the tiles of that day", () => {
    expect(getTileAddress("2026-12-23", { row: 1, column: 4 })).toBe(
      "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/2026-12-23/250m/2/1/4.jpg",
    );
  });

  test("shows whole where it has no hole", () => {
    expect(Math.min(...getPhotoShares(makePixels(20, 10, []), 20, 10))).toBe(1);
  });

  test("fades out softly before a hole, also over the edge of the map", () => {
    const shares = getPhotoShares(makePixels(20, 10, [[0, 5]]), 20, 10);
    const row = [...shares.slice(5 * 20, 6 * 20)];
    expect(row.slice(0, 7)).toEqual([0, 0, 0.25, 0.5, 0.75, 1, 1]);
    expect(row.slice(14).reverse()).toEqual([0, 0.25, 0.5, 0.75, 1, 1]);
    // Above it and under it too.
    expect([2, 3, 4, 6, 7, 8].map((at) => shares[at * 20])).toEqual([0.5, 0.25, 0, 0, 0.25, 0.5]);
  });

  test("is an error when NASA does not answer, so the page asks again later", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await expect(loadEarthPhoto(Date.parse("2026-12-25T12:00:00Z"))).rejects.toThrow("2026-12-23");
  });
});
