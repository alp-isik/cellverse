// A small pixel font, drawn in code, for the text on the picture: the place and the weather in the title, and the names
// of the cities on the globe.

// One character per font pixel: "#" is a lit pixel, "." is empty. Rows 0 to 6 are the height of a
// capital letter. Small letters start at row 2. A letter that goes below the line, like g or y, has
// 2 more rows. Each character has its own width.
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
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: ["....", "....", ".###", "#...", "#...", "#...", ".###"],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##", ".#..", ".#..", "###.", ".#..", ".#..", ".#.."],
  g: [".....", ".....", ".####", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: [".#.", "...", "##.", ".#.", ".#.", ".#.", "###"],
  j: ["..#", "...", ".##", "..#", "..#", "..#", "..#", "#.#", ".#."],
  k: ["#...", "#...", "#..#", "#.#.", "##..", "#.#.", "#..#"],
  l: ["##.", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "#...#", "####.", "#....", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", "#...#", ".####", "....#", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#..", ".#..", "###.", ".#..", ".#..", ".#..", "..##"],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#...#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
  // Letters that are not a plain letter with a mark.
  ı: ["...", "...", "##.", ".#.", ".#.", ".#.", "###"],
  ø: [".....", ".....", ".###.", "#..##", "#.#.#", "##..#", ".###."],
  Ø: [".###.", "#..##", "#..##", "#.#.#", "##..#", "##..#", ".###."],
  æ: [".......", ".......", ".##.##.", "...#..#", ".######", "#..#...", ".##.###"],
  Æ: [".####", "#.#..", "#.#..", "#####", "#.#..", "#.#..", "#.###"],
  ß: [".##.", "#..#", "#..#", "#.#.", "#..#", "#..#", "#.#."],
  ł: ["##.", ".#.", ".##", "##.", ".#.", ".#.", "###"],
  Ł: ["#....", "#....", "#.#..", "##...", "#....", "#....", "#####"],
  " ": ["..", "..", "..", "..", "..", "..", ".."],
  // A blank as wide as a digit (a figure space), so the clock keeps its width (see clock.js).
  "\u2007": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ",": ["..", "..", "..", "..", "..", ".#", ".#", "#."],
  ".": [".", ".", ".", ".", ".", ".", "#"],
  ":": [".", ".", "#", ".", "#", ".", "."],
  "-": ["...", "...", "...", "###", "...", "...", "..."],
  "'": ["#", "#", ".", ".", ".", ".", "."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": [".#", "#.", "#.", "#.", "#.", "#.", ".#"],
  ")": ["#.", ".#", ".#", ".#", ".#", ".#", "#."],
  "°": [".#.", "#.#", ".#.", "...", "...", "...", "..."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
};

// The marks over and under letters, like the ring of "å" or the cedilla of "ş". A letter with a mark
// is split into the letter and the mark (see getGlyphParts), so one mark serves every letter.
const MARKS_ABOVE = {
  "̀": ["#.", ".#"], // grave: è
  "́": [".#", "#."], // acute: é
  "̂": [".#.", "#.#"], // circumflex: ê
  "̃": [".#.#", "#.#."], // tilde: ã
  "̄": ["###"], // macron: ā
  "̆": ["#.#", ".#."], // breve: ğ
  "̇": ["#"], // dot: İ
  "̈": ["#.#"], // diaeresis: ö
  "̊": [".#.", "#.#", ".#."], // ring: å
  "̋": [".#.#", "#.#."], // double acute: ő
  "̌": ["#.#", ".#."], // caron: š
};
const MARKS_BELOW = {
  "̦": [".#", "#."], // comma: ș
  "̧": [".#", "#."], // cedilla: ş
  "̨": ["#.", ".#"], // ogonek: ą
};

// The rows of a capital letter. Small letters start at SMALL_LETTER_TOP.
const CAPITAL_HEIGHT = 7;
const SMALL_LETTER_TOP = 2;
// The space between 2 characters, in font pixels.
const CHARACTER_GAP = 1;
const TEXT_COLOR = "#ffffff";
// The small text has a dark outline all around, so it stays easy to read also in front of the sun.
// Over a white sky, the outline gives the white text a contrast of about 8:1 (WCAG AA asks 4.5:1).
const OUTLINE_COLOR = "rgba(0, 0, 0, 0.7)";

// Splits a character into its letter and its marks: "å" is "a" with a ring above. A character the
// font does not have becomes "?". Returns { rows, markAbove, markBelow }, the marks are null when
// there are none.
export function getGlyphParts(character) {
  if (Object.hasOwn(GLYPHS, character)) {
    return { rows: GLYPHS[character], markAbove: null, markBelow: null };
  }
  // NFD splits "å" into "a" and the ring "̊".
  const [letter, ...marks] = character.normalize("NFD");
  let markAbove = null;
  let markBelow = null;
  for (const mark of marks) {
    if (Object.hasOwn(MARKS_ABOVE, mark)) {
      markAbove = MARKS_ABOVE[mark];
    } else if (Object.hasOwn(MARKS_BELOW, mark)) {
      markBelow = MARKS_BELOW[mark];
    }
  }
  if (!Object.hasOwn(GLYPHS, letter) || (markAbove === null && markBelow === null)) {
    return { rows: GLYPHS["?"], markAbove: null, markBelow: null };
  }
  // An "i" with a mark above loses its own dot, like "í".
  let letterRows = GLYPHS[letter];
  if (letter === "i" && markAbove !== null) {
    letterRows = GLYPHS["ı"];
  }
  return { rows: letterRows, markAbove, markBelow };
}

// The row of a glyph where its mark above ends. On a capital, the mark sits right on top. On a small
// letter, one empty row stays between them, like the dot of "i".
function getMarkAboveBottomRow(rows) {
  if (rows[0].includes("#")) {
    return -1;
  }
  return SMALL_LETTER_TOP - 2;
}

// Lays out a text: where each picture goes, in font pixels, with row 0 at the top of the capitals.
// Returns { pieces, width, top, bottom }: pieces is a list of { rows, left, top }, top is the
// highest row and bottom the row under the lowest one, so the canvas fits the text exactly.
// gap is the room between 2 characters.
export function layOutText(text, gap = CHARACTER_GAP) {
  const pieces = [];
  let left = 0;
  let top = 0;
  let bottom = CAPITAL_HEIGHT;
  for (const character of text) {
    const parts = getGlyphParts(character);
    const width = parts.rows[0].length;
    pieces.push({ rows: parts.rows, left: left, top: 0 });
    bottom = Math.max(bottom, parts.rows.length);
    if (parts.markAbove !== null) {
      const markTop = getMarkAboveBottomRow(parts.rows) - parts.markAbove.length + 1;
      const markLeft = left + Math.floor((width - parts.markAbove[0].length) / 2);
      pieces.push({ rows: parts.markAbove, left: markLeft, top: markTop });
      top = Math.min(top, markTop);
    }
    if (parts.markBelow !== null) {
      const markLeft = left + Math.floor((width - parts.markBelow[0].length) / 2);
      pieces.push({ rows: parts.markBelow, left: markLeft, top: CAPITAL_HEIGHT });
      bottom = Math.max(bottom, CAPITAL_HEIGHT + parts.markBelow.length);
    }
    left += width + gap;
  }
  return { pieces: pieces, width: Math.max(0, left - gap), top: top, bottom: bottom };
}

// Calls drawPixel(x, y) for each lit font pixel of the laid-out text, with x and y counted from the
// top left of the text.
function forEachLitPixel(layout, drawPixel) {
  for (const piece of layout.pieces) {
    piece.rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          drawPixel(piece.left + column, piece.top + rowIndex - layout.top);
        }
      }
    });
  }
}

// Draws a laid-out small text on a canvas, one canvas pixel per font pixel, with the outline: each
// pixel next to the text, also on a slant, gets the outline color once, so the see-through color is
// even. The canvas gets the size of the text, plus 1 pixel on each side for the outline. The text is
// 1 pixel in from the top left: the lit pixel x, y is at x + 1, y + 1.
function drawOutlinedLayout(textCanvas, layout) {
  textCanvas.width = layout.width + 2;
  textCanvas.height = layout.bottom - layout.top + 2;
  const textCtx = textCanvas.getContext("2d");
  const litPixels = new Set();
  forEachLitPixel(layout, (x, y) => litPixels.add(`${x + 1},${y + 1}`));
  const outlinePixels = new Set();
  forEachLitPixel(layout, (x, y) => {
    for (let nextX = x; nextX <= x + 2; nextX++) {
      for (let nextY = y; nextY <= y + 2; nextY++) {
        const key = `${nextX},${nextY}`;
        if (!litPixels.has(key)) {
          outlinePixels.add(key);
        }
      }
    }
  });
  textCtx.fillStyle = OUTLINE_COLOR;
  for (const key of outlinePixels) {
    const [x, y] = key.split(",").map(Number);
    textCtx.fillRect(x, y, 1, 1);
  }
  textCtx.fillStyle = TEXT_COLOR;
  forEachLitPixel(layout, (x, y) => textCtx.fillRect(x + 1, y + 1, 1, 1));
}

export function measureSpacedText(text, gap) {
  return layOutText(text, gap).width;
}

// Draws a text of the title at x and y (the top left of its capitals), with a shadow half a font pixel to the lower
// right. look: { color, shadow, gap, size }, size is the canvas pixels of one font pixel.
export function drawSpacedText(ctx, text, x, y, { color, shadow, gap, size }) {
  const layout = layOutText(text, gap);
  for (const [offset, fill] of [
    [size / 2, shadow],
    [0, color],
  ]) {
    ctx.fillStyle = fill;
    forEachLitPixel(layout, (column, row) => {
      ctx.fillRect(x + column * size + offset, y + (row + layout.top) * size + offset, size, size);
    });
  }
}

// Draws the small text of the page (the names of the cities on the globe) with an outline: one font pixel is one canvas
// pixel, and one fine pixel of the scene (--fine-pixel in page.css).
export function drawSmallText(textCanvas, text) {
  drawOutlinedLayout(textCanvas, layOutText(text));
  textCanvas.style.width = `calc(${textCanvas.width} * var(--fine-pixel))`;
}
