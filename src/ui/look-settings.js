// The look of the scene: the display mode, the cell size and the color style (see src/cells/).
// The browser remembers it, like Hide. The address can set it for the tools: ?mode=classic&cell=4&color=tinted.
// One cell size for all modes: the size Alp picks stays when he changes the mode.

import { CELL_SIZES, COLOR_STYLES, MODES } from "../cells/character-sets.js";

// The key for the look in the browser's storage (localStorage).
export const LOOK_STORAGE_KEY = "pixel-window-look";

// Pixel at cell 1 is the scene as it is drawn. Tinted is the first color style for the character modes:
// plain Color leaves the dark parts of the scene too dark to read (Alp, 2026-12-09).
export function getDefaultLook() {
  return { mode: "pixel", color: "tinted", cell: 1 };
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
    if (isCellSize(stored.cell)) {
      look.cell = stored.cell;
    } else if (
      stored.cells !== null &&
      typeof stored.cells === "object" &&
      isCellSize(stored.cells[look.mode])
    ) {
      // A look saved before 2026-12-09 has a cell size per mode. Keep the one of its mode.
      look.cell = stored.cells[look.mode];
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
    look.cell = addressCell;
  }
  return look;
}

// The next mode in the list (step 1) or the one before (step -1), round and round.
export function stepMode(look, step) {
  const index = MODES.findIndex((mode) => mode.id === look.mode);
  const nextIndex = (index + step + MODES.length) % MODES.length;
  return { ...look, mode: MODES[nextIndex].id };
}

// The next bigger cell size (step 1) or the next smaller (step -1). It stops at the ends.
export function stepCellSize(look, step) {
  const index = CELL_SIZES.indexOf(look.cell);
  const nextIndex = Math.min(CELL_SIZES.length - 1, Math.max(0, index + step));
  return { ...look, cell: CELL_SIZES[nextIndex] };
}

// True for the look that is the scene as it is drawn: then there is nothing to convert.
export function isPlainPixels(look) {
  if (look.mode === "pixel" && look.cell === 1) {
    return true;
  }
  return false;
}
