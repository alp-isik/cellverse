// Mixed colors: what shows between two sets of sky colors.

import { describe, expect, it } from "vitest";
import { mixColors, mixColorSets } from "../src/world/drawing/colors.js";

describe("mixColors", () => {
  it("goes from the first color to the second", () => {
    expect(mixColors("#ffffff", "#000000", 0)).toBe("#ffffff");
    expect(mixColors("#ffffff", "#000000", 1)).toBe("#000000");
    // Half way from 255 to 0 is 127.5, so 128 (0x80).
    expect(mixColors("#ffffff", "#000000", 0.5)).toBe("#808080");
  });
});

describe("mixColorSets", () => {
  it("mixes each color, each color of a list and each number", () => {
    const day = { sun: "#ffffff", bands: ["#ffffff", "#000000"], stars: 0 };
    const night = { sun: "#000000", bands: ["#000000", "#000000"], stars: 1 };
    expect(mixColorSets(day, night, 0.5)).toEqual({
      sun: "#808080",
      bands: ["#808080", "#000000"],
      stars: 0.5,
    });
  });
});
