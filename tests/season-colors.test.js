// A part from another season, like a cherry tree in autumn, draws with the colors of its own season,
// tinted like the scene it stands in (getSeasonColorsLike in scenes.js).

import { describe, expect, it } from "vitest";
import { SCENES, getSeasonColorsLike } from "../src/background/world/scenes.js";

describe("getSeasonColorsLike", () => {
  it("gives the colors of its own season by day", () => {
    const shownColors = {
      skyTint: "#000000",
      skyTintAmount: 0,
      nightShare: 0,
      isStrongWind: false,
    };
    const colors = getSeasonColorsLike("spring", shownColors);
    expect(colors.blossomTree).toEqual(SCENES.spring.colors.blossomTree);
  });

  it("tints them like the scene around it at night", () => {
    const shownColors = {
      skyTint: "#000000",
      skyTintAmount: 0.5,
      nightShare: 1,
      isStrongWind: false,
    };
    const colors = getSeasonColorsLike("spring", shownColors);
    expect(colors.blossomTree[3]).not.toBe(SCENES.spring.colors.blossomTree[3]);
    expect(colors.nightShare).toBe(1);
  });
});
