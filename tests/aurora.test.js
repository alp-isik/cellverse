// The northern lights show where they really are: in a ring around the magnetic poles, and not in each night.

import { describe, expect, it } from "vitest";
import { getAuroraStrength, isAuroraPlace } from "../src/world/sky/aurora.js";

describe("isAuroraPlace", () => {
  it("shows them far in the north and far in the south", () => {
    expect(isAuroraPlace(59.91, 10.75)).toBe(true); // Oslo
    expect(isAuroraPlace(69.65, 18.96)).toBe(true); // Tromsø
    expect(isAuroraPlace(-60, 140)).toBe(true); // far in the south
  });

  it("does not show them closer to the equator", () => {
    expect(isAuroraPlace(39.93, 32.86)).toBe(false); // Ankara
    expect(isAuroraPlace(48.86, 2.35)).toBe(false); // Paris
    expect(isAuroraPlace(-33.87, 151.21)).toBe(false); // Sydney
  });
});

describe("getAuroraStrength", () => {
  const DAY = 24 * 60 * 60 * 1000;

  // In how many of the 200 nights from 1 September they are well seen at 23:00.
  function countNights(place) {
    const start = Date.parse("2026-09-01T23:00Z") - (place.longitude / 15) * (DAY / 24);
    const nights = Array.from({ length: 200 }, (_, i) => new Date(start + i * DAY));
    return nights.filter((night) => getAuroraStrength(night, place) > 0.3).length;
  }

  it("shows them in nearly every night under the ring", () => {
    expect(countNights({ latitude: 69.65, longitude: 18.96 })).toBeGreaterThan(180); // Tromsø
    expect(countNights({ latitude: 64.14, longitude: -21.9 })).toBeGreaterThan(180); // Reykjavik
  });

  it("shows them in some nights south of it", () => {
    const oslo = countNights({ latitude: 59.91, longitude: 10.75 });
    expect(oslo).toBeGreaterThan(10);
    expect(oslo).toBeLessThan(80);
  });

  it("never shows them far away", () => {
    expect(countNights({ latitude: 55.75, longitude: 37.62 })).toBe(0); // Moscow
  });
});
