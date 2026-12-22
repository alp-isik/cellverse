// The painted skylines: which place sees which city, and its windows.

import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findSkyline, getLitWindows, getPaintedCity } from "../src/painted/painted-city.js";
import { cities } from "../src/painted/skylines/skylines.json";

const LIST = [
  { id: "oslo", latitude: 59.91, longitude: 10.75 },
  { id: "ankara", latitude: 39.93, longitude: 32.86 },
];

describe("a painted skyline", () => {
  it("stands on the horizon of its city and of the places near it", () => {
    expect(findSkyline({ latitude: 59.91, longitude: 10.75 }, LIST).id).toBe("oslo");
    expect(findSkyline({ latitude: 59.95, longitude: 11.05 }, LIST).id).toBe("oslo");
  });

  it("is missing in every other place: there the horizon is empty", () => {
    expect(findSkyline({ latitude: 60.39, longitude: 5.32 }, LIST)).toBe(undefined);
    expect(findSkyline({ latitude: 60.39, longitude: 5.32 }, [])).toBe(undefined);
    expect(getPaintedCity({ latitude: 0, longitude: -150 })).toBe(null);
  });
});

describe("the list of skylines", () => {
  it("has both pictures of each city", () => {
    expect(cities.length).toBeGreaterThan(30);
    for (const { id } of cities) {
      expect(existsSync(`src/painted/skylines/${id}.webp`), id).toBe(true);
      expect(existsSync(`src/painted/skylines/${id}-mask.webp`), id).toBe(true);
    }
  });
});

describe("the windows", () => {
  it("are lit in the evening, and mostly dark in the dead of the night", () => {
    expect(getLitWindows(21)).toBeGreaterThan(0.7);
    expect(getLitWindows(4)).toBeLessThan(0.15);
  });

  it("change slowly, also over midnight", () => {
    for (let clock = 0; clock < 24; clock += 0.1) {
      const next = getLitWindows((clock + 0.1) % 24);
      expect(Math.abs(next - getLitWindows(clock))).toBeLessThan(0.05);
    }
  });
});
