// The tint of the color sets for dawn, dusk and night, and the day colors the caches draw with.

import { describe, expect, it } from "vitest";
import { deriveColors, makeShownColors, tintColors } from "../src/background/drawing/colors.js";

describe("tintColors", () => {
  it("mixes each color toward the tint, and the moonlit snow less", () => {
    const colors = { ground: "#ffffff", mountainSnow: "#ffffff", leaves: ["#ffffff", "#000000"] };
    // Half way from 255 to 0 is 127.5, so 128 (0x80). The snow gets 0.7 of the amount: 0.35 of the
    // way is 165.75, so 166 (0xa6).
    expect(tintColors(colors, "#000000", 0.5)).toEqual({
      ground: "#808080",
      mountainSnow: "#a6a6a6",
      leaves: ["#808080", "#000000"],
    });
  });

  it("keeps the values that are not colors", () => {
    const colors = { frostShare: 0.4, isStrongWind: true };
    expect(tintColors(colors, "#000000", 0.5)).toEqual(colors);
  });
});

describe("makeShownColors", () => {
  it("gives the tinted colors, the sky values and the day colors", () => {
    const shown = makeShownColors({ ground: "#ffffff", isStrongWind: true }, "#000000", 0.5, 1);
    expect(shown).toEqual({
      ground: "#808080",
      isStrongWind: true,
      skyTint: "#000000",
      skyTintAmount: 0.5,
      nightShare: 1,
      dayColors: {
        ground: "#ffffff",
        isStrongWind: true,
        skyTint: "#ffffff",
        skyTintAmount: 0,
        nightShare: 0,
      },
    });
  });
});

describe("deriveColors", () => {
  const makeLeafColors = (colors) => ({ leaf: colors.ground });

  it("makes the new set from the day colors and tints it the same way", () => {
    const shown = makeShownColors({ ground: "#ffffff" }, "#000000", 0.5, 1);
    const leafColors = deriveColors(shown, makeLeafColors);
    expect(leafColors.leaf).toBe("#808080");
    expect(leafColors.dayColors.leaf).toBe("#ffffff");
    expect(leafColors.nightShare).toBe(1);
  });

  it("only makes the new set from colors without day colors", () => {
    expect(deriveColors({ ground: "#123456" }, makeLeafColors)).toEqual({ leaf: "#123456" });
  });
});
