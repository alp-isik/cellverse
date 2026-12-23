// @vitest-environment jsdom
// The offline climate grid: reading a point from the bytes of a file, the height correction, the
// nearest point, and the way back to Open-Meteo where the grid has no file. The byte layout is the one
// in tools/climate/README.md.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  correctForHeight,
  correctSnowDaysForHeight,
  getNearestPoint,
  readClimatePoint,
} from "../src/place/climate-grid.js";
import { getMonthTemperaturesAt, getPlaceSeasons } from "../src/place/climate.js";

// jsdom cannot read a PNG, so the file's bytes come from makeTileBytes, and the land at every place
// is 0 m high.
vi.mock("../src/core/grey-png.js", () => ({ readGreyPngBytes: async () => makeTileBytes() }));
vi.mock("../src/place/land.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getGridLandAt: () => ({ heightM: 0 }),
}));

// A file has 49 layers of 41 x 41 points.
const POINTS_PER_SIDE = 41;
const LAYER_BYTES = POINTS_PER_SIDE * POINTS_PER_SIDE;

// The bytes of a file where the point at row 2, column 3 has a climate like Lisbon's at 300 m: 6.5 °C
// in every month but July (25.0 °C), 7.7 snow days in January, 52 mm of rain in every month. All other
// points are 0 bytes.
function makeTileBytes() {
  const bytes = new Uint8Array(49 * LAYER_BYTES);
  const point = 2 * POINTS_PER_SIDE + 3;
  const setByte = (layer, value) => {
    bytes[layer * LAYER_BYTES + point] = value;
  };
  for (let month = 0; month < 12; month++) {
    // 6.5 °C is 1065 tenths with the offset of 100 °C: 4 * 256 + 41.
    setByte(month, 4);
    setByte(12 + month, 41);
    // 52 mm is 13 steps of 4 mm.
    setByte(36 + month, 13);
  }
  // 25.0 °C in July is 1250 tenths: 4 * 256 + 226.
  setByte(12 + 6, 226);
  // 7.7 snow days in January, in tenths of a day.
  setByte(24, 77);
  // 300 m is 12 steps of 25 m.
  setByte(48, 12);
  return bytes;
}

describe("readClimatePoint", () => {
  it("reads the temperature, snow days, rain and height of a point from its bytes", () => {
    const point = readClimatePoint(makeTileBytes(), 2, 3);
    expect(point.monthTemperatures[0]).toBeCloseTo(6.5, 5);
    expect(point.monthTemperatures[6]).toBeCloseTo(25.0, 5);
    expect(point.monthSnowDays[0]).toBeCloseTo(7.7, 5);
    expect(point.monthSnowDays[1]).toBe(0);
    expect(point.monthRain).toEqual(new Array(12).fill(52));
    expect(point.heightM).toBe(300);
  });

  it("reads 0 bytes as -100 °C, the offset of the temperature", () => {
    expect(readClimatePoint(makeTileBytes(), 0, 0).monthTemperatures[0]).toBe(-100);
  });
});

describe("correctForHeight", () => {
  it("makes a place 300 m below its ERA5 point 1.95 °C warmer", () => {
    expect(correctForHeight(10, 300, 0)).toBeCloseTo(11.95, 5);
  });

  it("makes a place 1000 m above its ERA5 point 6.5 °C colder", () => {
    expect(correctForHeight(10, 0, 1000)).toBeCloseTo(3.5, 5);
  });
});

// The share of freezing days is 1 / (1 + e^(T / 2)) for a month mean of T °C (SNOW_DAY_SPREAD of 2).
describe("correctSnowDaysForHeight", () => {
  it("gives a place at 2 °C below a point at 0 °C 2 / (1 + e) of the point's snow days", () => {
    // At 0 °C half the days freeze, at 2 °C 1 / (1 + e) of them.
    expect(correctSnowDaysForHeight(10, 0, 2)).toBeCloseTo(20 / (1 + Math.E), 5);
  });

  it("keeps almost all snow days in a cold month: -8 °C at the place, -10 °C at the point", () => {
    // (1 + e^-5) / (1 + e^-4) = 0.98863
    expect(correctSnowDaysForHeight(10, -10, -8)).toBeCloseTo(9.8863, 3);
  });

  it("keeps the point's snow days at a place colder than the point", () => {
    expect(correctSnowDaysForHeight(10, 2, 0)).toBe(10);
  });
});

describe("getNearestPoint", () => {
  it("gives the point on the north west edge to a place just inside the block", () => {
    // Block N50E010: 60 north is row 0, 10 east is column 0.
    expect(getNearestPoint(59.99, 10.01)).toEqual({ row: 0, column: 0 });
  });

  it("gives the point on the south east edge to a place next to it", () => {
    // 50.01 north is next to 50, row 40. 19.99 east is next to 20, column 40.
    expect(getNearestPoint(50.01, 19.99)).toEqual({ row: 40, column: 40 });
  });

  it("finds the nearest point south of the equator and west of 0", () => {
    // Block S40W010: -30 is row 0. -33.93 is 3.93 degrees south of it, nearest to row 16 (-34.0).
    // 18.42 west lies 1.58 degrees east of -20: nearest to column 6 (-18.5).
    expect(getNearestPoint(-33.93, -18.42)).toEqual({ row: 16, column: 6 });
  });
});

describe("getPlaceClimate with the grid", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("takes the climate from the grid at the height of the place, and does not ask Open-Meteo", async () => {
    const fetchStub = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchStub);
    // Row 2, column 3 of block N30W010 is 39.5 north, 9.25 west, near Lisbon.
    expect(getMonthTemperaturesAt(39.51, -9.24)).toBe(null);
    await vi.waitFor(() => expect(getMonthTemperaturesAt(39.51, -9.24)).not.toBe(null));
    // January is 6.5 °C at the point. The point is 300 m high and the place 0 m, so there it is warmer.
    expect(getMonthTemperaturesAt(39.51, -9.24)[0]).toBeCloseTo(8.45, 5);
    const addresses = fetchStub.mock.calls.map(([address]) => address);
    expect(addresses).toEqual(["climate/N30W010.png"]);
  });

  it("asks Open-Meteo where the grid has no file (404)", async () => {
    // A year of days at 27 °C: summer all year.
    const time = [];
    for (let month = 1; month <= 12; month++) {
      time.push("2015-" + String(month).padStart(2, "0") + "-15");
    }
    const answer = { daily: { time, temperature_2m_mean: time.map(() => 27) } };
    const fetchStub = vi.fn((address) => {
      if (address.startsWith("climate/")) {
        return Promise.resolve({ ok: false, status: 404 });
      }
      return Promise.resolve({ ok: true, json: async () => answer });
    });
    vi.stubGlobal("fetch", fetchStub);

    expect(getPlaceSeasons(-62.5, -172.5)).toBe(null);
    await vi.waitFor(() =>
      expect(getPlaceSeasons(-62.5, -172.5)).toEqual(new Array(12).fill("summer")),
    );
    const addresses = fetchStub.mock.calls.map(([address]) => address);
    expect(addresses[0]).toBe("climate/S70W180.png");
    expect(addresses[1]).toMatch(/^https:\/\/archive-api\.open-meteo\.com\/v1\/archive\?/);
  });
});
