// The fireflies show only where and when they really glow.

import { afterEach, describe, expect, it } from "vitest";
import { isFireflyPlace, isLateSpring } from "../src/background/seasons/animals.js";
import { place } from "../src/background/sky/sun.js";
import { resetPageTime, setPageTime } from "../src/core/time.js";

describe("isFireflyPlace", () => {
  it("shows them in most of Europe and south of the equator", () => {
    expect(isFireflyPlace(59.91)).toBe(true); // Oslo
    expect(isFireflyPlace(48.86)).toBe(true); // Paris
    expect(isFireflyPlace(-33.87)).toBe(true); // Sydney
  });

  it("does not show them near the poles", () => {
    expect(isFireflyPlace(69.65)).toBe(false); // Tromsø
    expect(isFireflyPlace(-70)).toBe(false); // far in the south
  });
});

describe("isLateSpring", () => {
  const startLatitude = place.latitude;

  afterEach(() => {
    place.latitude = startLatitude;
    resetPageTime();
  });

  it("is May in the north", () => {
    place.latitude = 59.91;
    setPageTime(new Date(2026, 4, 20, 23));
    expect(isLateSpring()).toBe(true);
    setPageTime(new Date(2026, 3, 20, 23));
    expect(isLateSpring()).toBe(false);
  });

  it("is November in the south", () => {
    place.latitude = -33.87;
    setPageTime(new Date(2026, 10, 20, 23));
    expect(isLateSpring()).toBe(true);
    setPageTime(new Date(2026, 4, 20, 23));
    expect(isLateSpring()).toBe(false);
  });
});
