// Sunrise and sunset, and the season north and south of the equator.

import { afterEach, describe, expect, it } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { getSunTimes, place } from "../src/background/sky/sun.js";
import { getSeason } from "../src/background/world/season.js";

const OSLO = { latitude: 59.91, longitude: 10.75 };
// The sunrise equation is correct to within a few minutes, so the tests allow 10 minutes.
const TEN_MINUTES_IN_HOURS = 10 / 60;

afterEach(() => {
  setShownTimeZone(null);
  place.latitude = OSLO.latitude;
});

describe("getSunTimes", () => {
  it("gives a short day in Oslo in midwinter", () => {
    setShownTimeZone("Europe/Oslo");
    const times = getSunTimes(new Date("2026-12-21T12:00:00Z"), OSLO.latitude, OSLO.longitude);
    // Sunrise about 09:18 and sunset about 15:12.
    expect(Math.abs(times.sunrise - 9.3)).toBeLessThan(TEN_MINUTES_IN_HOURS);
    expect(Math.abs(times.sunset - 15.2)).toBeLessThan(TEN_MINUTES_IN_HOURS);
  });

  it("gives a long day in Oslo in midsummer, in summer time", () => {
    setShownTimeZone("Europe/Oslo");
    const times = getSunTimes(new Date("2026-06-21T12:00:00Z"), OSLO.latitude, OSLO.longitude);
    // Sunrise about 03:54 and sunset about 22:44.
    expect(Math.abs(times.sunrise - 3.9)).toBeLessThan(TEN_MINUTES_IN_HOURS);
    expect(Math.abs(times.sunset - 22.73)).toBeLessThan(TEN_MINUTES_IN_HOURS);
  });
});

describe("getSeason", () => {
  it("gives summer in July in the north, and winter in the south", () => {
    const july = new Date(2026, 6, 15, 12);
    place.latitude = OSLO.latitude;
    expect(getSeason(july)).toBe("summer");
    place.latitude = -33.87;
    expect(getSeason(july)).toBe("winter");
  });
});
