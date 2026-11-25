// Sunrise and sunset, and the season north and south of the equator.

import { afterEach, describe, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { getSunDate, getSunTimes, place } from "../src/background/sky/sun.js";
import { setTestValue } from "../src/core/test-values.js";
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
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the calendar while the climate is not known: summer in July in the north, winter in the south", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    const july = new Date(2026, 6, 15, 12);
    place.latitude = OSLO.latitude;
    expect(getSeason(july)).toBe("summer");
    place.latitude = -33.87;
    expect(getSeason(july)).toBe("winter");
  });

  it("follows the climate of the place once it is known: a place warm all year is summer in January", async () => {
    // A year of days at 27 degrees C: summer all year.
    const days = [];
    for (let month = 1; month <= 12; month++) {
      days.push("2015-" + String(month).padStart(2, "0") + "-15");
    }
    const answer = { daily: { time: days, temperature_2m_mean: days.map(() => 27) } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => answer }));
    // 25 degrees north, outside the guess near the equator (see season.js), so the calendar gives
    // winter until the answer comes.
    place.latitude = 25.3;
    place.longitude = 55.3;
    const january = new Date(2026, 0, 15, 12);

    expect(getSeason(january)).toBe("winter");
    await vi.waitFor(() => expect(getSeason(january)).toBe("summer"));
  });
});

describe("getSunDate", () => {
  afterEach(() => {
    setTestValue("season", null);
    vi.unstubAllGlobals();
  });

  it("gives a test summer a summer day south of the equator too", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    setTestValue("season", "summer");
    const now = new Date(2026, 10, 21, 12);
    place.latitude = 59.91;
    place.longitude = 10.75;
    expect(getSunDate(now).getMonth()).toBe(6);
    // Sydney, with a place no other test uses, so its climate is not known.
    place.latitude = -33.87;
    place.longitude = 151.21;
    expect(getSunDate(now).getMonth()).toBe(0);
  });
});
