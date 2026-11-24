// The pixel font: letters with marks, unknown characters, and the size of a laid-out text.

import { describe, expect, it } from "vitest";
import { getGlyphParts, layOutText } from "../src/ui/pixel-font.js";

describe("getGlyphParts", () => {
  it("splits a letter with a mark into the letter and the mark", () => {
    const ring = getGlyphParts("å");
    expect(ring.rows).toEqual(getGlyphParts("a").rows);
    expect(ring.markAbove).not.toBe(null);
    const cedilla = getGlyphParts("ş");
    expect(cedilla.rows).toEqual(getGlyphParts("s").rows);
    expect(cedilla.markBelow).not.toBe(null);
  });

  it("draws the letters of Alp's name and Turkish city names", () => {
    for (const character of "Işıkİstanbulğüöç") {
      expect(getGlyphParts(character).rows).not.toEqual(getGlyphParts("?").rows);
    }
  });

  it("drops the dot of an i that gets a mark", () => {
    expect(getGlyphParts("í").rows).toEqual(getGlyphParts("ı").rows);
  });

  it("draws a character it does not have as a question mark", () => {
    expect(getGlyphParts("東").rows).toEqual(getGlyphParts("?").rows);
  });
});

describe("layOutText", () => {
  it("keeps the clock the same size: 47 font pixels wide and 7 high", () => {
    const layout = layOutText("12:34:56", true);
    expect(layout.width).toBe(47);
    expect(layout.bottom - layout.top).toBe(7);
  });

  it("makes room for marks above and letters below the line", () => {
    expect(layOutText("Oslo", false).bottom - layOutText("Oslo", false).top).toBe(7);
    expect(layOutText("Ås", false).top).toBeLessThan(0);
    expect(layOutText("Sydney", false).bottom).toBe(9);
  });
});
