// The look of the scene: the display mode and the cell size (see src/cells/).
// The browser remembers it, like Hide. The address can set it for the tools: ?mode=ascii&cell=3.
// One cell size for all modes: the size Alp picks stays when he changes the mode.

import { CELL_SIZES, MODES } from "../cells/character-sets.js";

// The key for the look in the browser's storage (localStorage).
export const LOOK_STORAGE_KEY = "pixel-window-look";

// Pixel at cell 1 is the scene as it is drawn.
function getDefaultLook() {
  return { mode: "pixel", cell: 1 };
}

function isMode(id) {
  return MODES.some((mode) => mode.id === id);
}

// A mode that was renamed: the old name in a saved look or a link still works.
const RENAMED_MODES = { classic: "ascii" };
// The biggest cell size. A look saved with a bigger cell (up to 8 before 2026-12-11) gets this one.
const BIGGEST_CELL = CELL_SIZES[CELL_SIZES.length - 1];

function toModeId(id) {
  if (Object.hasOwn(RENAMED_MODES, id)) {
    return RENAMED_MODES[id];
  }
  return id;
}

// A known cell size, a bigger whole number as the biggest one, or null.
function toCellSize(size) {
  if (CELL_SIZES.includes(size)) {
    return size;
  }
  if (Number.isInteger(size) && size > BIGGEST_CELL) {
    return BIGGEST_CELL;
  }
  return null;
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
    if (isMode(toModeId(stored.mode))) {
      look.mode = toModeId(stored.mode);
    }
    if (toCellSize(stored.cell) !== null) {
      look.cell = toCellSize(stored.cell);
    } else if (stored.cells !== null && typeof stored.cells === "object") {
      // A look saved before 2026-12-09 has a cell size per mode. Keep the one of its mode.
      const oldCell = toCellSize(stored.cells[stored.mode]);
      if (oldCell !== null) {
        look.cell = oldCell;
      }
    }
  }
  const addressMode = toModeId(addressParams.get("mode"));
  if (isMode(addressMode)) {
    look.mode = addressMode;
  }
  const addressCell = toCellSize(Number(addressParams.get("cell")));
  if (addressCell !== null) {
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
