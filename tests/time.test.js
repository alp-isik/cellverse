// The shown time zone of a searched city: its offset from UTC, also in summer time, and the hours the
// clock shows there. The tests give the same answer on any computer, whatever its own time zone.
// Also the world clock, which follows the day speed of the panel.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCurrentHour,
  getDateAtHour,
  getShownUtcOffsetMinutes,
  getTestHour,
  getWorldSeconds,
  resetPageTime,
  setPageSpeed,
  setShownTimeZone,
  toShownTime,
} from "../src/core/time.js";
import { setTestValue } from "../src/core/test-values.js";

afterEach(() => {
  setShownTimeZone(null);
  setTestValue("hour", null);
  vi.unstubAllEnvs();
});

describe("getShownUtcOffsetMinutes", () => {
  it("gives the offset of a city, with summer time", () => {
    setShownTimeZone("Asia/Tokyo");
    expect(getShownUtcOffsetMinutes(new Date("2026-11-24T00:00:00Z"))).toBe(540);
    setShownTimeZone("Australia/Sydney");
    // Summer time in Sydney in November, but not in July.
    expect(getShownUtcOffsetMinutes(new Date("2026-11-24T00:00:00Z"))).toBe(660);
    expect(getShownUtcOffsetMinutes(new Date("2026-07-15T00:00:00Z"))).toBe(600);
  });

  it("works with half hours and with places west of UTC", () => {
    setShownTimeZone("Asia/Kolkata");
    expect(getShownUtcOffsetMinutes(new Date("2026-11-24T00:00:00Z"))).toBe(330);
    setShownTimeZone("America/New_York");
    expect(getShownUtcOffsetMinutes(new Date("2026-11-24T00:00:00Z"))).toBe(-300);
  });
});

describe("setShownTimeZone", () => {
  it("falls back to the computer's own time zone for a missing or unknown one", () => {
    const date = new Date("2026-11-24T00:00:00Z");
    setShownTimeZone("Not/A_Zone");
    expect(getShownUtcOffsetMinutes(date)).toBe(-date.getTimezoneOffset());
    setShownTimeZone(undefined);
    expect(getShownUtcOffsetMinutes(date)).toBe(-date.getTimezoneOffset());
  });
});

describe("the hour in the shown time zone", () => {
  it("shows the city's hour on the clock", () => {
    setShownTimeZone("Asia/Tokyo");
    const midnightInLondon = new Date("2026-11-24T00:00:00Z");
    expect(toShownTime(midnightInLondon).getHours()).toBe(9);
    expect(getCurrentHour(midnightInLondon)).toBe(9);
  });

  it("shows the city's hour on the night the computer's own clock goes forward", () => {
    vi.stubEnv("TZ", "Europe/Oslo");
    setShownTimeZone("Australia/Sydney");
    // 23:30 UTC on 28 March 2026 is 10:30 on 29 March in Sydney (UTC+11). Oslo goes from 02:00 to
    // 03:00 in between, at 01:00 UTC.
    const lateEvening = new Date("2026-03-28T23:30:00Z");
    expect(getCurrentHour(lateEvening)).toBe(10.5);
    expect(toShownTime(lateEvening).getDate()).toBe(29);
  });

  it("finds a time of day in the city", () => {
    setShownTimeZone("Asia/Tokyo");
    const oneInTheAfternoon = getDateAtHour(new Date("2026-11-24T00:00:00Z"), 13);
    expect(oneInTheAfternoon.toISOString()).toBe("2026-11-24T04:00:00.000Z");
  });

  it("finds 13:00 on the day the clocks go forward, and leaves the given date alone", () => {
    vi.stubEnv("TZ", "Europe/Oslo");
    // 29 March 2026: Oslo goes from 02:00 to 03:00. 13:00 summer time is 11:00 UTC.
    const morning = new Date("2026-03-29T08:00:00Z");
    expect(getDateAtHour(morning, 13).toISOString()).toBe("2026-03-29T11:00:00.000Z");
    expect(morning.toISOString()).toBe("2026-03-29T08:00:00.000Z");
  });

  it("follows the city's clock change, not the computer's", () => {
    vi.stubEnv("TZ", "Europe/Oslo");
    setShownTimeZone("Australia/Sydney");
    // 5 April 2026: Sydney goes from 03:00 back to 02:00, from UTC+11 to UTC+10.
    const morningInSydney = new Date("2026-04-04T20:00:00Z");
    // 01:00 is still summer time, so it is 14:00 UTC the day before. 13:00 is UTC+10.
    expect(getDateAtHour(morningInSydney, 1).toISOString()).toBe("2026-04-04T14:00:00.000Z");
    expect(getDateAtHour(morningInSydney, 13).toISOString()).toBe("2026-04-05T03:00:00.000Z");
  });
});

describe("getTestHour", () => {
  it("gives the hour from the address", () => {
    setTestValue("hour", "6.5");
    expect(getTestHour()).toBe(6.5);
  });

  it("leaves out an hour that is not a number or not an hour of the day", () => {
    for (const testText of ["abc", "1e400", "99", "-5", "24", "", " "]) {
      setTestValue("hour", testText);
      expect(getTestHour()).toBe(null);
    }
  });
});

describe("the world clock", () => {
  let realMs = 1000;

  function waitRealSeconds(seconds) {
    realMs += seconds * 1000;
  }

  function getWorldSecondsDuring(realSeconds) {
    const start = getWorldSeconds();
    waitRealSeconds(realSeconds);
    return getWorldSeconds() - start;
  }

  afterEach(() => {
    resetPageTime();
    vi.restoreAllMocks();
  });

  it("runs at the speed the panel buttons give, up to 16 times", () => {
    vi.spyOn(performance, "now").mockImplementation(() => realMs);
    resetPageTime();
    expect(getWorldSecondsDuring(2)).toBeCloseTo(2);
    setPageSpeed(60);
    expect(getWorldSecondsDuring(2)).toBeCloseTo(8);
    setPageSpeed(600);
    expect(getWorldSecondsDuring(2)).toBeCloseTo(16);
    setPageSpeed(3600);
    expect(getWorldSecondsDuring(2)).toBeCloseTo(32);
  });

  it("stands still while the day is paused", () => {
    vi.spyOn(performance, "now").mockImplementation(() => realMs);
    setPageSpeed(0);
    expect(getWorldSecondsDuring(5)).toBe(0);
  });

  it("does not jump when the speed changes", () => {
    vi.spyOn(performance, "now").mockImplementation(() => realMs);
    setPageSpeed(60);
    waitRealSeconds(3);
    const before = getWorldSeconds();
    setPageSpeed(3600);
    expect(getWorldSeconds()).toBeCloseTo(before);
  });
});
