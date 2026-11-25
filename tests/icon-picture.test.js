// The icon picture: its size, and what each season and light puts in it.

import { describe, expect, it } from "vitest";
import { makeIconPicture, ICON_GRID_SIZE, SEA_TOP } from "../src/ui/icon-picture.js";

const SUN_COLOR = "#ffd23f";
const MOON_COLOR = "#f4eed2";

function makeLook(season, light) {
  return { season: season, leftLight: light, rightLight: light };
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
    const summerSea = makeIconPicture(makeLook("summer", "day")).slice(SEA_TOP);
    const winterSea = makeIconPicture(makeLook("winter", "day")).slice(SEA_TOP);
    expect(hasColor(summerSea, SUN_COLOR)).toBe(true);
    expect(hasColor(winterSea, SUN_COLOR)).toBe(false);
  });

  it("changes with the light and the season", () => {
    const summerDay = makeIconPicture(makeLook("summer", "day"));
    const summerNight = makeIconPicture(makeLook("summer", "night"));
    const winterDay = makeIconPicture(makeLook("winter", "day"));
    expect(summerNight).not.toEqual(summerDay);
    expect(winterDay).not.toEqual(summerDay);
  });
});
