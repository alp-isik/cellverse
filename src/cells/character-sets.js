// The display modes, the cell sizes and the color styles of the cell view (see cell-view.js).
// This folder imports nothing from the app, so another app can use it too.

// Pixel draws each cell as one square of its color. Mosaic draws it as a small stone tile with grout
// around it. The character modes draw a character, picked by the brightness of the cell from a set
// that goes from dark to light. A space is an empty cell.
export const MODES = [
  { id: "pixel", name: "Pixel", kind: "pixel" },
  { id: "mosaic", name: "Mosaic", kind: "mosaic" },
  { id: "classic", name: "Classic", kind: "characters", characters: " .:-=+*#%@" },
  { id: "blocks", name: "Blocks", kind: "characters", characters: " ░▒▓█" },
  {
    id: "dense",
    name: "Dense",
    kind: "characters",
    characters: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  },
  { id: "dots", name: "Dots", kind: "characters", characters: " ·•●" },
  // 1 to 8 dots, added in a spread order (like a dither), so a half-lit area does not turn into
  // stripes of full left columns.
  { id: "braille", name: "Braille", kind: "characters", characters: " ⠁⠅⠕⢕⢝⢽⢿⣿" },
];

// The size of a cell, in pixels of the source canvas.
export const CELL_SIZES = [1, 2, 3, 4, 6, 8];

// How the character modes are colored. Color: each character in the color of its cell, on black.
// Tinted: the same, on a dark version of the cell color. Green and Mono: one color, brighter for a
// brighter cell.
export const COLOR_STYLES = [
  { id: "color", name: "Color" },
  { id: "tinted", name: "Tinted" },
  { id: "green", name: "Green" },
  { id: "mono", name: "Mono" },
];

export function getMode(id) {
  return MODES.find((mode) => mode.id === id);
}
