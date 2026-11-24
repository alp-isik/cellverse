// The icon picture: its size, and what each season, time and light puts in it.

import { describe, expect, it } from "vitest";
import { makeIconPicture, ICON_GRID_SIZE } from "../src/ui/icon-picture.js";

const SUN_COLOR = "#ffd23f";
const MOON_COLOR = "#f4eed2";

function makeLook(season, light, clockText = "12:00") {
  return { clockText: clockText, season: season, leftLight: light, rightLight: light };
}

function hasColor(picture, color) {
  for (const row of picture) {
    if (row.includes(color)) {
      return true;
    }
  }
  return false;
}

describe("makeIconPicture", () => {
  it("fills every pixel of the 32 x 32 grid", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) {
      const picture = makeIconPicture(makeLook(season, "day"));
      expect(picture.length).toBe(ICON_GRID_SIZE);
      for (const row of picture) {
        expect(row.length).toBe(ICON_GRID_SIZE);
        expect(row.every((color) => color !== "")).toBe(true);
      }
    }
  });

  it("shows the sun by day and the moon at night", () => {
    const day = makeIconPicture(makeLook("summer", "day"));
    expect(hasColor(day, SUN_COLOR)).toBe(true);
    expect(hasColor(day, MOON_COLOR)).toBe(false);
    const night = makeIconPicture(makeLook("summer", "night"));
    expect(hasColor(night, SUN_COLOR)).toBe(false);
    expect(hasColor(night, MOON_COLOR)).toBe(true);
  });

  it("has no light of the sun on the winter ice", () => {
    const summerSea = makeIconPicture(makeLook("summer", "day")).slice(24);
    const winterSea = makeIconPicture(makeLook("winter", "day")).slice(24);
    expect(hasColor(summerSea, SUN_COLOR)).toBe(true);
    expect(hasColor(winterSea, SUN_COLOR)).toBe(false);
  });

  it("changes with the time and the season", () => {
    const noon = makeIconPicture(makeLook("summer", "day", "12:00"));
    const evening = makeIconPicture(makeLook("summer", "day", "18:45"));
    const winterNoon = makeIconPicture(makeLook("winter", "day", "12:00"));
    expect(evening).not.toEqual(noon);
    expect(winterNoon).not.toEqual(noon);
  });
});
