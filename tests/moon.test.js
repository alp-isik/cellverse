// The moon phase from the date, how much of the moon is lit, and its lit side north and south.

import { afterEach, describe, expect, it } from "vitest";
import { getMoonLight, getMoonPhase, isMoonLitOnRight } from "../src/background/sky/moon.js";
import { place } from "../src/background/sky/sun.js";

describe("getMoonPhase", () => {
  it("gives a full moon on 24 November 2026", () => {
    expect(getMoonPhase(new Date("2026-11-24T12:00:00Z"))).toBeCloseTo(0.5, 1);
  });

  it("gives a new moon on 9 November 2026", () => {
    const phase = getMoonPhase(new Date("2026-11-09T12:00:00Z"));
    // Just before or just after the new moon: close to 0 or close to 1.
    expect(Math.min(phase, 1 - phase)).toBeLessThan(0.03);
  });
});

describe("getMoonLight", () => {
  it("gives no light at a new moon, half at a half moon, and all at a full moon", () => {
    expect(getMoonLight(0)).toBeCloseTo(0);
    expect(getMoonLight(0.25)).toBeCloseTo(0.5);
    expect(getMoonLight(0.5)).toBeCloseTo(1);
  });
});

describe("isMoonLitOnRight", () => {
  const homeLatitude = place.latitude;
  afterEach(() => {
    place.latitude = homeLatitude;
  });

  it("lights a growing moon on the right in the north", () => {
    place.latitude = 59.91;
    expect(isMoonLitOnRight(0.25)).toBe(true);
    expect(isMoonLitOnRight(0.75)).toBe(false);
  });

  it("lights a growing moon on the left in the south", () => {
    place.latitude = -33.87;
    expect(isMoonLitOnRight(0.25)).toBe(false);
  });
});
