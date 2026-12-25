// The sharp parts of the Earth: which level a view needs, and which parts lie under a place. The numbers are worked out by hand.
import { describe, expect, test } from "vitest";
import { GROUND_LEVELS, findTiles, pickLevel, toMap } from "../src/globe/earth/tile-math.js";

const getLevel = (source, zoom) =>
  GROUND_LEVELS.find((level) => level.source === source && level.zoom === zoom);
const EQUATOR = 0;

describe("the place on a map", () => {
  // A part of level 6 has 288 / 64 = 4.5 degrees. Oslo: (10.75 + 180) / 4.5 = 42.39, and (90 - 59.9) / 4.5 = 6.69.
  test("counts from longitude -180 and from the north", () => {
    const { x, y } = toMap(getLevel("land", 6), { latitude: 59.9, longitude: 10.75 });
    expect(x).toBeCloseTo(42.39, 2);
    expect(y).toBeCloseTo(6.69, 2);
  });

  // The known tile of Greenwich in the Mercator grid of zoom 10 is 511 / 340.
  test("follows the grid of Mercator for Sentinel-2", () => {
    const [tile] = findTiles(getLevel("deep", 10), [{ latitude: 51.4779, longitude: -0.0015 }]);
    expect([tile.column, tile.row]).toEqual([511, 340]);
  });

  test("has the equator in the middle", () => {
    for (const level of GROUND_LEVELS) {
      expect(toMap(level, { latitude: 0, longitude: 0 })).toEqual({
        x: level.columns / 2,
        y: level.rows / 2,
      });
    }
  });
});

describe("the level of a view", () => {
  // One pixel of level 4 has 18 / 512 = 0.0352 degrees, and may be 1.5 pixels of the screen: enough down to 0.0234.
  test("is the coarsest one that is sharp", () => {
    expect(pickLevel(GROUND_LEVELS, 0.024, EQUATOR)).toBe(getLevel("land", 4));
    expect(pickLevel(GROUND_LEVELS, 0.023, EQUATOR)).toBe(getLevel("land", 5));
  });

  // Level 6 has 0.0088 degrees for a pixel: enough down to 0.00586. After it comes Sentinel-2.
  test("goes over to Sentinel-2 where the map of NASA ends", () => {
    expect(pickLevel(GROUND_LEVELS, 0.0059, EQUATOR)).toBe(getLevel("land", 6));
    expect(pickLevel(GROUND_LEVELS, 0.0058, EQUATOR).source).toBe("deep");
  });

  // At 60 degrees north a pixel of Mercator is half as large, so a coarser level is enough: 360 / 256 / 512 / 2 = 0.00137.
  test("is coarser near the poles for Sentinel-2", () => {
    expect(pickLevel(GROUND_LEVELS, 0.001, 60)).toBe(getLevel("deep", 8));
    expect(pickLevel(GROUND_LEVELS, 0.001, EQUATOR)).toBe(getLevel("deep", 9));
  });

  test("is the finest one when nothing is sharp enough", () => {
    expect(pickLevel(GROUND_LEVELS, 0.00001, EQUATOR)).toBe(GROUND_LEVELS.at(-1));
  });
});

describe("the parts in a window", () => {
  test("come once each, in the order of the places", () => {
    const places = [
      { latitude: 46, longitude: 9 },
      { latitude: 46.1, longitude: 9.1 },
      { latitude: 60, longitude: 9 },
    ];
    const keys = findTiles(getLevel("land", 4), places).map(({ key }) => key);
    // 18 degrees each: column 189 / 18 = 10, rows 44 / 18 = 2 and 30 / 18 = 1.
    expect(keys).toEqual(["land/4/2/10", "land/4/1/10"]);
  });

  test("go around at longitude 180", () => {
    const [tile] = findTiles(getLevel("land", 5), [{ latitude: 0, longitude: 180 }]);
    expect(tile.column).toBe(0);
  });
});
