// @vitest-environment jsdom
// The time row of the menu: which button is lit.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  document.body.innerHTML = PAGE_HTML;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Now", () => {
  // It is 07:27 in Oslo, in winter.
  it("is lit at the hour of now, also on a date with the other clock time", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T06:27:00Z") });
    const time = await import("../src/core/time.js");
    const { showTimeRow } = await import("../src/ui/menu/time-row.js");
    time.setShownTimeZone("Europe/Oslo");
    const readLit = () => document.querySelector("[data-jump][aria-pressed=true]").dataset.jump;
    for (const month of [0, 3, 6, 9]) {
      time.setPageTime(time.getShownDate(2026, month, 15, 7.45));
      showTimeRow();
      expect(readLit(), `month ${month + 1}`).toBe("now");
    }
    time.setPageTime(time.getShownDate(2026, 6, 15, 8.45));
    showTimeRow();
    expect(readLit()).toBe("day");
  });

  // A new date leaves out the part of a second of the clock.
  it("stays lit after many picks of a season", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T11:00:00.900Z") });
    const time = await import("../src/core/time.js");
    const { showTimeRow } = await import("../src/ui/menu/time-row.js");
    const { setSeason } = await import("../src/ui/menu/season-row.js");
    time.setShownTimeZone("Europe/Oslo");
    for (const season of ["spring", "summer", "autumn", "winter", "spring", "summer"]) {
      vi.setSystemTime(Date.now() + 900);
      setSeason(season);
      showTimeRow();
      expect(document.querySelector("[data-jump][aria-pressed=true]").dataset.jump).toBe("now");
    }
  });
});

// The right times are worked out with the formula of the NOAA solar calculator, on the clock that counts after the change.
describe("the sun times of a day when the clock changes", () => {
  it.each([
    // now, sunrise by the clock of the morning, in minutes of the day
    ["Oslo", 59.91, 10.75, "Europe/Oslo", "2027-03-28T00:59:00Z", 6 * 60 + 55],
    ["Oslo", 59.91, 10.75, "Europe/Oslo", "2026-10-25T00:30:00Z", 7 * 60 + 21],
    ["New York", 40.71, -74.01, "America/New_York", "2027-03-14T06:59:00Z", 7 * 60 + 10],
    ["Sydney", -33.87, 151.21, "Australia/Sydney", "2027-04-03T15:30:00Z", 6 * 60 + 9],
  ])("are right in %s before the change", async (_, latitude, longitude, zone, now, sunrise) => {
    const time = await import("../src/core/time.js");
    const { place } = await import("../src/place/place.js");
    const { showTimeRow, startTimeRow } = await import("../src/ui/menu/time-row.js");
    Object.assign(place, { latitude, longitude });
    time.setShownTimeZone(zone);
    time.setPageTime(new Date(now));
    showTimeRow();
    const [hours, minutes] = document
      .getElementById("menu-sun-times")
      .textContent.match(/sunrise (\d+):(\d+)/)
      .slice(1)
      .map(Number);
    expect(Math.abs(hours * 60 + minutes - sunrise)).toBeLessThanOrEqual(3);

    // Dawn goes to that sunrise.
    startTimeRow();
    document.querySelector('[data-jump="dawn"]').click();
    const shown = time.getCurrentHour(time.getPageTime()) * 60;
    expect(Math.abs(shown - sunrise)).toBeLessThanOrEqual(3);
  });
});
