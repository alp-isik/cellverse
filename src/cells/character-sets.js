// The display modes and the cell sizes of the cell view (see cell-view.js).
// This folder imports nothing from the app, so another app can use it too.

// Pixel draws each cell as one square of its color. Mosaic draws it as a small stone tile with grout
// around it. The character modes draw a character from a set that goes from dark to light, picked by
// the brightness of the cell and the ink of each character (see makeLevelTable in cell-math.js). A
// space is an empty cell.
export const MODES = [
  { id: "pixel", name: "Pixel", kind: "pixel" },
  { id: "mosaic", name: "Mosaic", kind: "mosaic" },
  { id: "ascii", name: "ASCII", kind: "characters", characters: " .:-=+*#%@" },
  { id: "dots", name: "Dots", kind: "characters", characters: " ·•●" },
  // 1 to 8 dots, added in a spread order (like a dither), so a half-lit area does not turn into
  // stripes of full left columns.
  { id: "braille", name: "Braille", kind: "characters", characters: " ⠁⠅⠕⢕⢝⢽⢿⣿" },
];

// The size of a cell, in pixels of the source canvas. A bigger cell shows too little of the scene.
export const CELL_SIZES = [1, 2, 3];

export function getMode(id) {
  return MODES.find((mode) => mode.id === id);
}
