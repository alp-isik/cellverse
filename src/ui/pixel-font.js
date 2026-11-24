// A small bold pixel font, drawn in code, for the clock and the temperature. It matches the pixel art of
// the scene and the weather icon. A text is drawn on its own small canvas, which the page scales up.

// One character per font pixel, 7 high: "#" is a lit pixel, "." is empty.
const GLYPHS = {
  0: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  3: ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  6: ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  9: [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  ":": [".", ".", "#", ".", "#", ".", "."],
  "-": ["...", "...", "...", "###", "...", "...", "..."],
  "°": [".#.", "#.#", ".#.", "...", "...", "...", "..."],
  C: [".###", "#...", "#...", "#...", "#...", "#...", ".###"],
};
const FONT_HEIGHT = 7;
// The space between 2 characters, in font pixels.
const CHARACTER_GAP = 1;
// The font is bold: each lit pixel also lights the pixel to its right, so each character is one
// font pixel wider than its picture.
const BOLD_EXTRA = 1;
const TEXT_COLOR = "#ffffff";
// A hard shadow keeps the text easy to read on light scenes, like snow.
const SHADOW_COLOR = "rgba(0, 0, 0, 0.3)";

// The width of a text in font pixels: each character and the gaps between them.
function getTextWidth(text) {
  let width = 0;
  for (const character of text) {
    width += GLYPHS[character][0].length + BOLD_EXTRA + CHARACTER_GAP;
  }
  return width - CHARACTER_GAP;
}

// Draws the lit pixels of a text at an offset, in one color. pixelSize is the canvas pixels of one
// font pixel.
function drawGlyphs(textCtx, text, pixelSize, offset, color) {
  textCtx.fillStyle = color;
  let left = 0;
  for (const character of text) {
    const rows = GLYPHS[character];
    rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          const x = (left + column) * pixelSize + offset;
          const y = rowIndex * pixelSize + offset;
          textCtx.fillRect(x, y, (1 + BOLD_EXTRA) * pixelSize, pixelSize);
        }
      }
    });
    left += rows[0].length + BOLD_EXTRA + CHARACTER_GAP;
  }
}

// Draws a text on a canvas: first the shadow, one canvas pixel to the lower right, then the text.
// The canvas gets the size of the text, plus 1 canvas pixel for the shadow. Only the characters of
// GLYPHS can be drawn: digits, ":", "-", "°" and "C".
export function drawPixelText(textCanvas, text, pixelSize) {
  textCanvas.width = getTextWidth(text) * pixelSize + 1;
  textCanvas.height = FONT_HEIGHT * pixelSize + 1;
  const textCtx = textCanvas.getContext("2d");
  drawGlyphs(textCtx, text, pixelSize, 1, SHADOW_COLOR);
  drawGlyphs(textCtx, text, pixelSize, 0, TEXT_COLOR);
}
