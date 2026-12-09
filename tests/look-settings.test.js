// The look settings (ui/look-settings.js): from the address and the saved text, and the mode and cell size
// keys.

import { describe, expect, it } from "vitest";
import { isPlainPixels, readLook, stepCellSize, stepMode } from "../src/ui/look-settings.js";

function readFrom(address, storedText = null) {
  return readLook(new URLSearchParams(address), storedText);
}

describe("readLook", () => {
  it("starts as Pixel at cell 1 in color, with nothing saved", () => {
    const look = readFrom("");
    expect(look.mode).toBe("pixel");
    expect(look.cell).toBe(1);
    expect(look.color).toBe("color");
    expect(isPlainPixels(look)).toBe(true);
  });

  it("reads the mode, the cell and the color from the address", () => {
    const look = readFrom("?mode=classic&cell=4&color=tinted");
    expect(look.mode).toBe("classic");
    expect(look.cell).toBe(4);
    expect(look.color).toBe("tinted");
  });

  it("reads the saved look", () => {
    const look = readFrom("", JSON.stringify({ mode: "mosaic", color: "green", cell: 6 }));
    expect(look.mode).toBe("mosaic");
    expect(look.cell).toBe(6);
    expect(look.color).toBe("green");
  });

  it("reads a look saved with a cell size per mode, the way it was before 2026-12-09", () => {
    const look = readFrom("", JSON.stringify({ mode: "classic", cells: { pixel: 1, classic: 6 } }));
    expect(look.mode).toBe("classic");
    expect(look.cell).toBe(6);
  });

  it("lets the address win over the saved look", () => {
    const look = readFrom("?mode=dots&cell=2", JSON.stringify({ mode: "mosaic", cell: 8 }));
    expect(look.mode).toBe("dots");
    expect(look.cell).toBe(2);
  });

  it("leaves out values it does not know, and a broken saved text", () => {
    const look = readFrom("?mode=fancy&cell=5&color=pink", "{not json");
    expect(look.mode).toBe("pixel");
    expect(look.cell).toBe(1);
    expect(look.color).toBe("color");
  });

  it("gives every mode cell 1 when nothing set the cell", () => {
    expect(readFrom("?mode=braille").cell).toBe(1);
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
    expect(stepCellSize(look, 1).cell).toBe(6);
    expect(stepCellSize(look, -1).cell).toBe(3);
  });

  it("stops at cell 1 and at cell 8", () => {
    expect(stepCellSize(readFrom("?cell=1"), -1).cell).toBe(1);
    expect(stepCellSize(readFrom("?mode=classic&cell=8"), 1).cell).toBe(8);
  });

  it("keeps the cell size when the mode changes", () => {
    const look = stepCellSize(readFrom("?mode=classic&cell=4"), 1);
    expect(stepMode(look, 1).cell).toBe(6);
    expect(stepMode(look, -1).cell).toBe(6);
  });

  it("makes Pixel at cell 2 a converted look", () => {
    expect(isPlainPixels(readFrom("?cell=2"))).toBe(false);
  });
});
