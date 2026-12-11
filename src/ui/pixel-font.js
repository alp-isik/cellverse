// A small pixel font, drawn in code, for all the text on the page: the clock, the place name and the
// weather. It matches the pixel art of the scene and the weather icon. A text is drawn on its own small
// canvas, which the page scales up. The clock is bold and big, all other text is regular and smaller.
// It also holds the small icons: the magnifier and the house on a canvas, and the gear of
// the panel as an SVG, lined up with the letters of the panel font next to it.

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
// A bold text: each lit pixel also lights the pixel to its right, so each character is one font pixel
// wider than its picture. Only the clock is bold, because its digits have room for it.
const BOLD_EXTRA = 1;
const TEXT_COLOR = "#ffffff";
// A hard shadow keeps the big clock digits easy to read on light scenes, like snow.
const SHADOW_COLOR = "rgba(0, 0, 0, 0.7)";
// The small text has a dark outline all around, so it stays easy to read also in front of the sun.
// Over a white sky, the outline gives the white text a contrast of about 8:1 (WCAG AA asks 4.5:1).
const OUTLINE_COLOR = "rgba(0, 0, 0, 0.7)";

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

// Draws the lit pixels of the laid-out text, in one color. offset moves it, for the shadow.
function drawPieces(textCtx, layout, pixelSize, isBold, offset, color) {
  const litWidth = isBold ? 1 + BOLD_EXTRA : 1;
  textCtx.fillStyle = color;
  forEachLitPixel(layout, (x, y) => {
    textCtx.fillRect(
      x * pixelSize + offset,
      y * pixelSize + offset,
      litWidth * pixelSize,
      pixelSize,
    );
  });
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

export function drawPixelText(textCanvas, text, pixelSize, isBold = false) {
  drawLayout(textCanvas, layOutText(text, isBold), pixelSize, isBold);
}

// The page shows one canvas pixel of the small text as one fine pixel of the scene (--fine-pixel in
// styles.css). The rows of an accent above and a descender below the capitals go to the styles too,
// so the place card can line up every text and icon on its capitals.
function setSmallTextSize(textCanvas, layout) {
  textCanvas.style.width = `calc(${textCanvas.width} * var(--fine-pixel))`;
  textCanvas.style.setProperty("--rows-above-capitals", -layout.top);
  textCanvas.style.setProperty("--rows-below-capitals", layout.bottom - CAPITAL_HEIGHT);
}

// Draws the small text of the page (the place name and the weather): one font pixel is one canvas pixel.
export function drawSmallText(textCanvas, text) {
  const layout = layOutText(text, false);
  drawOutlinedLayout(textCanvas, layout);
  setSmallTextSize(textCanvas, layout);
}

// A magnifier, as high as a capital letter. It shows that a click on the place name searches a city.
// prettier-ignore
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
// prettier-ignore
const HOUSE = [
  "...#...",
  "..###..",
  ".#####.",
  "#######",
  ".##.##.",
  ".##.##.",
  ".##.##.",
];

// Draws a small icon at the size of the small text, with the same outline.
function drawSmallIcon(iconCanvas, rows) {
  const layout = {
    pieces: [{ rows: rows, left: 0, top: 0 }],
    width: rows[0].length,
    top: 0,
    bottom: CAPITAL_HEIGHT,
  };
  drawOutlinedLayout(iconCanvas, layout);
  setSmallTextSize(iconCanvas, layout);
}

export function drawMagnifier(iconCanvas) {
  drawSmallIcon(iconCanvas, MAGNIFIER);
}

// Draws the house of the button that goes back to the visitor's own place.
export function drawHouse(iconCanvas) {
  drawSmallIcon(iconCanvas, HOUSE);
}

// A gear with 8 teeth, for the settings tab of the panel.
// prettier-ignore
const GEAR = [
  "....###....",
  ".##.###.##.",
  ".#########.",
  "..#######..",
  "####...####",
  "####...####",
  "####...####",
  "..#######..",
  ".#########.",
  ".##.###.##.",
  "....###....",
];

// Draws a pixel picture as one SVG path, one square per lit pixel. The panel tabs change their text
// color, so the picture takes it (fill: currentColor in styles.css), and it stays sharp at every size.
function drawSvgIcon(iconSvg, rows) {
  const squares = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "#") {
        squares.push(`M${x} ${y}h1v1h-1z`);
      }
    }
  });
  iconSvg.setAttribute("viewBox", `0 0 ${rows[0].length} ${rows.length}`);
  iconSvg.querySelector("path").setAttribute("d", squares.join(""));
}

// Draws the gear of the settings tab.
export function drawGear(iconSvg) {
  drawSvgIcon(iconSvg, GEAR);
}

// A canvas to measure the letters of the panel font with.
let measureCanvas = null;

// Lines up an SVG icon with the capitals of the text next to it, like the icons of the place card:
// the same middle, in whole screen pixels. The panel font is not the pixel font, so the browser gives
// the rows of the letters above and below the baseline, at the size they have on the screen. The icon
// gets as many rows above them as below them, as many as fit in 1em, so it is a bit higher than the
// letters. Equal rows on both sides matter: an icon with an even number of rows next to a letter with
// an odd number cannot have the same middle (the 16 rows of the gear next to the 11 rows of "O" were
// half a pixel off). The size and the place go to the styles (.tab-icon in styles.css).
export function lineUpIconWithText(iconSvg, textElement) {
  const style = getComputedStyle(textElement);
  const ratio = window.devicePixelRatio;
  const fontSize = parseFloat(style.fontSize) * ratio;
  if (measureCanvas === null) {
    measureCanvas = document.createElement("canvas");
  }
  const context = measureCanvas.getContext("2d");
  context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
  const letters = context.measureText(textElement.textContent.trim());
  const rowsAbove = Math.round(letters.actualBoundingBoxAscent);
  const rowsBelow = Math.round(letters.actualBoundingBoxDescent);
  const sideRows = Math.floor((Math.round(fontSize) - rowsAbove - rowsBelow) / 2);
  const iconRows = rowsAbove + rowsBelow + 2 * sideRows;
  iconSvg.style.setProperty("--icon-size", `${iconRows / ratio}px`);
  iconSvg.style.setProperty("--icon-below-baseline", `${(rowsBelow + sideRows) / ratio}px`);
}
