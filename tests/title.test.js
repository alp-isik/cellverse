// The title in the lower left corner: how it writes the time, breaks a long name, and how dark its shade is. And the
// line of the day in the menu.

import { describe, expect, it } from "vitest";
import { breakLines, getTitleTime, layOut } from "../src/ui/title-layout.js";
import { getShadeStrength } from "../src/ui/title-shade.js";
import { setTimeFormat } from "../src/ui/visitor-format.js";

document.body.insertAdjacentHTML("beforeend", '<div id="day-line"></div>');
const { getDayParts } = await import("../src/ui/menu/day-line.js");

describe("getTitleTime", () => {
  it("leaves out the seconds in the time, and keeps the room of the first digit in 12-hour time", () => {
    setTimeFormat("24h");
    expect(getTitleTime(9, 5, 7)).toEqual({ time: "09:05", period: "", seconds: "07" });
    setTimeFormat("12h");
    expect(getTitleTime(9, 5, 7)).toEqual({ time: " 9:05", period: "AM", seconds: "07" });
    expect(getTitleTime(22, 5, 7)).toEqual({ time: "10:05", period: "PM", seconds: "07" });
  });
});

describe("breakLines", () => {
  it("breaks between words, and keeps a short text on one line", () => {
    expect(breakLines("OSLO, NORWAY", 200, 2)).toEqual(["OSLO, NORWAY"]);
    expect(breakLines("HO CHI MINH CITY, VIETNAM", 120, 2)).toEqual([
      "HO CHI MINH CITY,",
      "VIETNAM",
    ]);
  });
});

describe("layOut", () => {
  const placeName = "OSLO, NORWAY";
  const weather = "THUNDERSTORM -12°C";

  it("puts the place and the weather on one line of a wide window, and under each other on a phone", () => {
    const wide = layOut({ size: { width: 640, height: 360 }, placeName, weather });
    expect(new Set(wide.lines.map(({ y }) => y)).size).toBe(1);
    const phone = layOut({ size: { width: 166, height: 360 }, placeName, weather });
    expect(phone.lines.map(({ text }) => text)).toEqual([placeName, "THUNDERSTORM", "-12°C"]);
  });

  it("keeps the last line at the same height, however many lines there are", () => {
    const getLastRow = (size) => layOut({ size, placeName, weather }).lines.at(-1).y;
    expect(getLastRow({ width: 640, height: 360 })).toBe(360 - 20 - 7);
    expect(getLastRow({ width: 166, height: 360 })).toBe(360 - 12 - 7);
  });
});

describe("getShadeStrength", () => {
  const fill = (color) => Array.from({ length: 200 }, () => color);

  it("is weak over a night and strong over snow", () => {
    expect(getShadeStrength(fill([12, 14, 30]))).toBeCloseTo(0.12);
    expect(getShadeStrength(fill([250, 252, 255]))).toBeGreaterThan(0.5);
  });

  it("gives the cream text a contrast of 4.5:1 over snow", () => {
    const toLinear = (value) =>
      value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    const getLight = ([r, g, b]) =>
      0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    const strength = getShadeStrength(fill([250, 252, 255]));
    const behind = [250, 252, 255].map((value, i) => value + ([8, 12, 28][i] - value) * strength);
    const contrast = (getLight([255, 246, 228]) + 0.05) / (getLight(behind) + 0.05);
    expect(contrast).toBeGreaterThanOrEqual(4.5);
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
