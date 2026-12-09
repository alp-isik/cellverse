// The look settings (ui/look-settings.js): from the address and the saved text, and the mode and cell size
// keys.

import { describe, expect, it } from "vitest";
import {
  getCellSize,
  isPlainPixels,
  readLook,
  stepCellSize,
  stepMode,
} from "../src/ui/look-settings.js";

function readFrom(address, storedText = null) {
  return readLook(new URLSearchParams(address), storedText);
}

describe("readLook", () => {
  it("starts as Pixel at cell 1 in color, with nothing saved", () => {
    const look = readFrom("");
    expect(look.mode).toBe("pixel");
    expect(getCellSize(look)).toBe(1);
    expect(look.color).toBe("color");
    expect(isPlainPixels(look)).toBe(true);
  });

  it("reads the mode, the cell and the color from the address", () => {
    const look = readFrom("?mode=classic&cell=4&color=tinted");
    expect(look.mode).toBe("classic");
    expect(getCellSize(look)).toBe(4);
    expect(look.color).toBe("tinted");
  });

  it("reads the saved look", () => {
    const look = readFrom(
      "",
      JSON.stringify({ mode: "mosaic", color: "green", cells: { mosaic: 6 } }),
    );
    expect(look.mode).toBe("mosaic");
    expect(getCellSize(look)).toBe(6);
    expect(look.color).toBe("green");
  });

  it("lets the address win over the saved look", () => {
    const look = readFrom(
      "?mode=dots&cell=2",
      JSON.stringify({ mode: "mosaic", cells: { dots: 8 } }),
    );
    expect(look.mode).toBe("dots");
    expect(getCellSize(look)).toBe(2);
  });

  it("leaves out values it does not know, and a broken saved text", () => {
    const look = readFrom("?mode=fancy&cell=5&color=pink", "{not json");
    expect(look.mode).toBe("pixel");
    expect(getCellSize(look)).toBe(1);
    expect(look.color).toBe("color");
  });

  it("gives a character mode cell 4 when nothing set its cell", () => {
    expect(getCellSize(readFrom("?mode=braille"))).toBe(4);
  });
});

describe("the mode and cell size keys", () => {
  it("steps from Pixel to Mosaic, and back from Pixel to Braille", () => {
    const look = readFrom("");
    expect(stepMode(look, 1).mode).toBe("mosaic");
    expect(stepMode(look, -1).mode).toBe("braille");
  });

  it("steps the cell size from 4 to 6 and to 3", () => {
    const look = readFrom("?mode=classic&cell=4");
    expect(getCellSize(stepCellSize(look, 1))).toBe(6);
    expect(getCellSize(stepCellSize(look, -1))).toBe(3);
  });

  it("stops at cell 1 and at cell 8", () => {
    expect(getCellSize(stepCellSize(readFrom("?cell=1"), -1))).toBe(1);
    expect(getCellSize(stepCellSize(readFrom("?mode=classic&cell=8"), 1))).toBe(8);
  });

  it("keeps the cell size of each mode apart", () => {
    const look = stepCellSize(readFrom("?mode=classic&cell=4"), 1);
    const pixelLook = { ...look, mode: "pixel" };
    expect(getCellSize(pixelLook)).toBe(1);
    expect(getCellSize({ ...pixelLook, mode: "classic" })).toBe(6);
  });

  it("makes Pixel at cell 2 a converted look", () => {
    expect(isPlainPixels(readFrom("?cell=2"))).toBe(false);
  });
});
