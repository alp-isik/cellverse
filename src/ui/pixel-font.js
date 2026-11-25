// A small pixel font, drawn in code, for all the text on the page: the clock, the place name and the
// weather. It matches the pixel art of the scene and the weather icon. A text is drawn on its own small
// canvas, which the page scales up. The clock is bold and big, all other text is regular and smaller.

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
  "ı": ["...", "...", "##.", ".#.", ".#.", ".#.", "###"],
  "ø": [".....", ".....", ".###.", "#..##", "#.#.#", "##..#", ".###."],
  "Ø": [".###.", "#..##", "#..##", "#.#.#", "##..#", "##..#", ".###."],
  "æ": [".......", ".......", ".##.##.", "...#..#", ".######", "#..#...", ".##.###"],
  "Æ": [".####", "#.#..", "#.#..", "#####", "#.#..", "#.#..", "#.###"],
  "ß": [".##.", "#..#", "#..#", "#.#.", "#..#", "#..#", "#.#."],
  "ł": ["##.", ".#.", ".##", "##.", ".#.", ".#.", "###"],
  "Ł": ["#....", "#....", "#.#..", "##...", "#....", "#....", "#####"],
  " ": ["..", "..", "..", "..", "..", "..", ".."],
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
// A bold text: each lit pixel also lights the pixel to its right, so each character is one font pixel
// wider than its picture. Only the clock is bold, because its digits have room for it.
const BOLD_EXTRA = 1;
const TEXT_COLOR = "#ffffff";
// A hard shadow keeps the text easy to read on light scenes, like snow.
const SHADOW_COLOR = "rgba(0, 0, 0, 0.3)";

// Splits a character into its letter and its marks: "å" is "a" with a ring above. A character the font
// does not have becomes "?". Returns { rows, markAbove, markBelow }, the marks are null when there are none.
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
export function layOutText(text, isBold) {
  const boldExtra = isBold ? BOLD_EXTRA : 0;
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
    left += width + boldExtra + CHARACTER_GAP;
  }
  return { pieces: pieces, width: Math.max(0, left - CHARACTER_GAP), top: top, bottom: bottom };
}

// Draws the lit pixels of the laid-out text, in one color. offset moves it, for the shadow.
function drawPieces(textCtx, layout, pixelSize, isBold, offset, color) {
  const litWidth = isBold ? 1 + BOLD_EXTRA : 1;
  textCtx.fillStyle = color;
  for (const piece of layout.pieces) {
    piece.rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          const x = (piece.left + column) * pixelSize + offset;
          const y = (piece.top + rowIndex - layout.top) * pixelSize + offset;
          textCtx.fillRect(x, y, litWidth * pixelSize, pixelSize);
        }
      }
    });
  }
}

// Draws a laid-out text on a canvas: first the shadow, one canvas pixel to the lower right, then the
// text. The canvas gets the size of the text, plus 1 canvas pixel for the shadow. pixelSize is the
// canvas pixels of one font pixel.
function drawLayout(textCanvas, layout, pixelSize, isBold) {
  textCanvas.width = layout.width * pixelSize + 1;
  textCanvas.height = (layout.bottom - layout.top) * pixelSize + 1;
  const textCtx = textCanvas.getContext("2d");
  drawPieces(textCtx, layout, pixelSize, isBold, 1, SHADOW_COLOR);
  drawPieces(textCtx, layout, pixelSize, isBold, 0, TEXT_COLOR);
}

export function drawPixelText(textCanvas, text, pixelSize, isBold = false) {
  drawLayout(textCanvas, layOutText(text, isBold), pixelSize, isBold);
}

// The page shows one canvas pixel of the small text as one fine pixel of the scene (--fine-pixel in
// styles.css).
function setSmallTextWidth(textCanvas) {
  textCanvas.style.width = `calc(${textCanvas.width} * var(--fine-pixel))`;
}

// Draws the small text of the page (the place name and the weather): one font pixel is one canvas pixel.
export function drawSmallText(textCanvas, text) {
  drawPixelText(textCanvas, text, 1);
  setSmallTextWidth(textCanvas);
}

// A magnifier, as high as a capital letter. It shows that a click on the place name searches a city.
const MAGNIFIER = [
  ".###...",
  "#...#..",
  "#...#..",
  "#...#..",
  ".###...",
  "....##.",
  ".....##",
];

// A house, as high as a capital letter. A click on it goes back to the visitor's own place.
const HOUSE = [
  "...#...",
  "..###..",
  ".#####.",
  "#######",
  ".##.##.",
  ".##.##.",
  ".##.##.",
];

// Draws a small icon at the size of the small text, with the same shadow.
function drawSmallIcon(iconCanvas, rows) {
  const layout = { pieces: [{ rows: rows, left: 0, top: 0 }], width: rows[0].length, top: 0, bottom: CAPITAL_HEIGHT };
  drawLayout(iconCanvas, layout, 1, false);
  setSmallTextWidth(iconCanvas);
}

// Draws the magnifier next to the place name.
export function drawMagnifier(iconCanvas) {
  drawSmallIcon(iconCanvas, MAGNIFIER);
}

// Draws the house of the button that goes back to the visitor's own place.
export function drawHouse(iconCanvas) {
  drawSmallIcon(iconCanvas, HOUSE);
}
