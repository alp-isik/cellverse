// The look settings (ui/look-settings.js): from the address and the saved text, and the mode and cell size
// keys.

import { afterEach, describe, expect, it } from "vitest";
import {
  LOOK_STORAGE_KEY,
  isPlainPixels,
  readLook,
  readSavedLook,
  stepCellSize,
  stepMode,
} from "../src/ui/look-settings.js";

afterEach(() => {
  localStorage.clear();
});

function readFrom(address, savedText = null) {
  if (savedText !== null) {
    localStorage.setItem(LOOK_STORAGE_KEY, savedText);
  }
  return readLook(new URLSearchParams(address), readSavedLook());
}

describe("readLook", () => {
  it("starts as Pixel at cell 1 with nothing saved", () => {
    const look = readFrom("");
    expect(look.mode).toBe("pixel");
    expect(look.cell).toBe(1);
    expect(isPlainPixels(look)).toBe(true);
  });

  it("reads the mode and the cell from the address", () => {
    const look = readFrom("?mode=ascii&cell=3");
    expect(look.mode).toBe("ascii");
    expect(look.cell).toBe(3);
  });

  it("reads the saved look", () => {
    const look = readFrom("", JSON.stringify({ mode: "mosaic", cell: 2 }));
    expect(look.mode).toBe("mosaic");
    expect(look.cell).toBe(2);
  });

  it("reads a look saved with a cell size per mode, the way it was before 2026-12-09", () => {
    const look = readFrom("", JSON.stringify({ mode: "mosaic", cells: { pixel: 1, mosaic: 2 } }));
    expect(look.mode).toBe("mosaic");
    expect(look.cell).toBe(2);
  });

  it("turns a saved Classic into ASCII and a cell bigger than 3 into 3 (both before 2026-12-11)", () => {
    const look = readFrom("", JSON.stringify({ mode: "classic", cell: 8 }));
    expect(look.mode).toBe("ascii");
    expect(look.cell).toBe(3);
    expect(readFrom("?mode=classic&cell=6").mode).toBe("ascii");
    expect(readFrom("?mode=classic&cell=6").cell).toBe(3);
  });

  it("starts as Pixel when the saved mode was removed (Blocks, Dense)", () => {
    expect(readFrom("", JSON.stringify({ mode: "blocks", cell: 2 })).mode).toBe("pixel");
    expect(readFrom("?mode=dense").mode).toBe("pixel");
  });

  it("lets the address win over the saved look", () => {
    const look = readFrom("?mode=dots&cell=2", JSON.stringify({ mode: "mosaic", cell: 8 }));
    expect(look.mode).toBe("dots");
    expect(look.cell).toBe(2);
  });

  it("leaves out values it does not know, and a broken saved text", () => {
    const look = readFrom("?mode=fancy&cell=0", "{not json");
    expect(look.mode).toBe("pixel");
    expect(look.cell).toBe(1);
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

  it("steps the cell size from 2 to 3 and to 1", () => {
    const look = readFrom("?mode=ascii&cell=2");
    expect(stepCellSize(look, 1).cell).toBe(3);
    expect(stepCellSize(look, -1).cell).toBe(1);
  });

  it("stops at cell 1 and at cell 3", () => {
    expect(stepCellSize(readFrom("?cell=1"), -1).cell).toBe(1);
    expect(stepCellSize(readFrom("?mode=ascii&cell=3"), 1).cell).toBe(3);
  });

  it("keeps the cell size when the mode changes", () => {
    const look = stepCellSize(readFrom("?mode=ascii&cell=1"), 1);
    expect(stepMode(look, 1).cell).toBe(2);
    expect(stepMode(look, -1).cell).toBe(2);
  });

  it("makes Pixel at cell 2 a converted look", () => {
    expect(isPlainPixels(readFrom("?cell=2"))).toBe(false);
  });
});
