// The look of the scene: the display mode, the cell size and the color style (see src/cells/).
// The browser remembers it, like Hide. The address can set it for the tools: ?mode=classic&cell=4&color=tinted.
// Each mode keeps its own cell size, so Pixel stays sharp after a try of Classic at 8.

import { CELL_SIZES, COLOR_STYLES, MODES } from "../cells/character-sets.js";

// The key for the look in the browser's storage (localStorage).
export const LOOK_STORAGE_KEY = "pixel-window-look";

// Pixel at cell 1 is the scene as it is drawn. The other modes start at cell 4, where the characters
// and the tiles are big enough to see.
const DEFAULT_CELLS = { pixel: 1, mosaic: 4, classic: 4, blocks: 4, dense: 4, dots: 4, braille: 4 };

export function getDefaultLook() {
  return { mode: "pixel", color: "color", cells: { ...DEFAULT_CELLS } };
}

function isMode(id) {
  return MODES.some((mode) => mode.id === id);
}

function isColorStyle(id) {
  return COLOR_STYLES.some((style) => style.id === id);
}

function isCellSize(size) {
  return CELL_SIZES.includes(size);
}

// The saved look, or null when there is none or it is broken.
function parseStoredLook(storedText) {
  if (storedText === null) {
    return null;
  }
  try {
    return JSON.parse(storedText);
  } catch (error) {
    return null;
  }
}

// The look from the saved text and the address. The address wins. A value that is not known is left out.
// addressParams: URLSearchParams. storedText: the saved JSON text, or null.
export function readLook(addressParams, storedText) {
  const look = getDefaultLook();
  const stored = parseStoredLook(storedText);
  if (stored !== null && typeof stored === "object") {
    if (isMode(stored.mode)) {
      look.mode = stored.mode;
    }
    if (isColorStyle(stored.color)) {
      look.color = stored.color;
    }
    if (stored.cells !== null && typeof stored.cells === "object") {
      for (const mode of MODES) {
        if (isCellSize(stored.cells[mode.id])) {
          look.cells[mode.id] = stored.cells[mode.id];
        }
      }
    }
  }
  if (isMode(addressParams.get("mode"))) {
    look.mode = addressParams.get("mode");
  }
  if (isColorStyle(addressParams.get("color"))) {
    look.color = addressParams.get("color");
  }
  const addressCell = Number(addressParams.get("cell"));
  if (isCellSize(addressCell)) {
    look.cells[look.mode] = addressCell;
  }
  return look;
}

export function getCellSize(look) {
  return look.cells[look.mode];
}

// The next mode in the list (step 1) or the one before (step -1), round and round.
export function stepMode(look, step) {
  const index = MODES.findIndex((mode) => mode.id === look.mode);
  const nextIndex = (index + step + MODES.length) % MODES.length;
  return { ...look, mode: MODES[nextIndex].id };
}

// The next bigger cell size (step 1) or the next smaller (step -1). It stops at the ends.
export function stepCellSize(look, step) {
  const index = CELL_SIZES.indexOf(getCellSize(look));
  const nextIndex = Math.min(CELL_SIZES.length - 1, Math.max(0, index + step));
  return { ...look, cells: { ...look.cells, [look.mode]: CELL_SIZES[nextIndex] } };
}

// True for the look that is the scene as it is drawn: then there is nothing to convert.
export function isPlainPixels(look) {
  if (look.mode === "pixel" && getCellSize(look) === 1) {
    return true;
  }
  return false;
}
