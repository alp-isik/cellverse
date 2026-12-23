// @vitest-environment jsdom
// The title in the lower left corner: its time, which letters it takes, and how dark its shade is. And the line of the day in the
// menu.

import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

document.body.insertAdjacentHTML("beforeend", '<main id="title"></main><div id="day-line"></div>');
const { getShadeStrength, pickInk } = await import("../src/ui/title-shade.js");
const { getDayParts } = await import("../src/ui/menu/day-line.js");

const SNOW = [214, 220, 236];
const NIGHT = [12, 14, 30];
const PAVEMENT = [150, 140, 130];
const fill = (color, count = 200) => Array.from({ length: count }, () => color);

describe("getShadeStrength", () => {
  it("is nothing for light letters over a night, and for dark ink over snow", () => {
    expect(getShadeStrength(fill(NIGHT), "light")).toBe(0);
    expect(getShadeStrength(fill(SNOW), "dark")).toBe(0);
  });

  it("gives light letters a contrast of 4.5:1 over snow and over a grey street", () => {
    const toLinear = (value) =>
      value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    const getLight = ([r, g, b]) =>
      0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    for (const color of [SNOW, PAVEMENT]) {
      const strength = getShadeStrength(fill(color), "light");
      const behind = color.map((value, i) => value + ([8, 12, 28][i] - value) * strength);
      const contrast = (getLight([255, 246, 228]) + 0.05) / (getLight(behind) + 0.05);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
      expect(strength).toBeLessThan(0.8);
    }
  });
});

describe("pickInk", () => {
  it("is dark only where every line lies on something bright", () => {
    expect(pickInk([fill(SNOW), fill(SNOW)], null)).toBe("dark");
    expect(pickInk([fill(NIGHT)], null)).toBe("light");
    expect(pickInk([fill(SNOW), [...fill(SNOW), ...fill(NIGHT)]], null)).toBe("light");
  });

  it("stays as it is when the picture changes a little", () => {
    // Between the two: dark ink needs a bit of shade here.
    const duller = fill([118, 124, 136]);
    expect(pickInk([duller], "dark")).toBe("dark");
    expect(pickInk([duller], "light")).toBe("light");
  });
});

describe("getDayParts", () => {
  it("is one part on a normal day, and two when the sun sets after midnight", () => {
    expect(getDayParts({ sunrise: 6, sunset: 18, polar: null })).toEqual([[6, 18]]);
    expect(getDayParts({ sunrise: 2, sunset: 24.5, polar: null })).toEqual([
      [0, 0.5],
      [2, 24],
    ]);
  });

  it("is the whole day under the midnight sun, and nothing in a polar night", () => {
    expect(getDayParts({ sunrise: 0, sunset: 24, polar: "day" })).toEqual([[0, 24]]);
    expect(getDayParts({ sunrise: 12, sunset: 12, polar: "night" })).toEqual([]);
  });
});

describe("the time of the title", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  // The night of 28 March 2027: a computer in Oslo skips the hour from 02:00, at 01:00 UTC. London skips the one from 01:00.
  it.each([
    ["Europe/London", "2027-03-28T01:15:30Z", "02:15:30"],
    ["Asia/Tokyo", "2027-03-27T17:30:00Z", "02:30:00"],
    ["America/New_York", "2027-03-28T06:40:59Z", "02:40:59"],
    ["Europe/Oslo", "2027-03-28T01:15:00Z", "03:15:00"],
  ])("is right in %s in the hour that the clock of the computer skips", async (zone, now, time) => {
    vi.stubEnv("TZ", "Europe/Oslo");
    vi.useFakeTimers({ now: new Date(now) });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
      },
    );
    vi.resetModules();
    document.body.innerHTML = fs
      .readFileSync("index.html", "utf8")
      .match(/<body>([\s\S]*)<\/body>/)[1];
    const { setShownTimeZone } = await import("../src/core/time.js");
    const { setTimeFormat } = await import("../src/ui/visitor-format.js");
    setShownTimeZone(zone);
    setTimeFormat("24h");
    await import("../src/ui/title.js");
    expect(document.getElementById("clock-text").textContent).toBe(time);
  });
});
