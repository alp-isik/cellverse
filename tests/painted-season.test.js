// The time of the year in a painted view: how far a season has come at a place, and what it does to the picture.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { getSeasonShare, getStage } from "../src/painted/season-stage.js";

// The months of a place like Oslo: winter from November to March, summer from June to August.
const MONTHS =
  "winter winter winter spring spring summer summer summer autumn autumn winter winter".split(" ");

describe("getSeasonShare", () => {
  it("counts the months of the season, also over the new year", () => {
    expect(getSeasonShare(MONTHS, "winter", 10, 0)).toBe(0);
    expect(getSeasonShare(MONTHS, "winter", 0, 0.5)).toBe(0.5);
    expect(getSeasonShare(MONTHS, "winter", 2, 1)).toBe(1);
    expect(getSeasonShare(MONTHS, "summer", 6, 0.5)).toBe(0.5);
  });

  it("is the middle for a season that is not now, all year long, or while the climate is not known", () => {
    expect(getSeasonShare(MONTHS, "summer", 0, 0.9)).toBe(0.5);
    expect(getSeasonShare(Array(12).fill("summer"), "summer", 3, 0.9)).toBe(0.5);
    expect(getSeasonShare(null, "winter", 0, 0.9)).toBe(0.5);
  });
});

describe("getStage", () => {
  it("shows each season like itself in its middle", () => {
    expect(getStage("summer", 0.5)).toBeCloseTo(1);
    expect(getStage("autumn", 0.5)).toBeCloseTo(2);
    expect(getStage("winter", 0.5)).toBeCloseTo(4);
  });

  it("starts the winter with the first snow, and melts some of it at its end", () => {
    expect(getStage("winter", 0)).toBeCloseTo(3);
    expect(getStage("winter", 1)).toBeCloseTo(3.4);
  });

  it("stays the same all through a mild winter", () => {
    expect(getStage("mildWinter", 0)).toBe(getStage("mildWinter", 1));
  });
});

describe("getSeason", () => {
  it("gives the summer green trees, no snow and no ice", () => {
    expect(getSeason({ at: 1 })).toMatchObject({
      fallen: 0,
      turned: 0,
      snow: 0,
      ice: 0,
      isWarm: true,
    });
  });

  it("gives deep winter snow, ice and bare trees", () => {
    expect(getSeason({ at: 4 })).toMatchObject({ fallen: 1, snow: 1, ice: 1, isWarm: false });
  });

  it("gives a mild winter bare trees, but no snow and no ice", () => {
    expect(getSeason({ at: 2.5, isMild: true })).toMatchObject({ fallen: 1, snow: 0, ice: 0 });
  });

  it("keeps water open that cannot freeze", () => {
    expect(getSeason({ at: 4, canFreeze: false }).ice).toBe(0);
  });

  it("lays fresh snow on a green meadow, and takes nothing away from a deep winter", () => {
    expect(getSeason({ at: 1, snowfall: 0.5 }).snow).toBe(0.5);
    expect(getSeason({ at: 4, snowfall: 0.5 }).snow).toBe(1);
  });
});
