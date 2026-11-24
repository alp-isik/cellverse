// The clock on the page: it shows the page time (see time.js) as HH:MM:SS, in the shown time zone.
// The digits are pixel art, drawn in code on a small canvas (#clock-pixels) that the page scales up,
// so they match the scene and the weather icon. The time is also in #clock-text for screen readers.

import { getPageTime, toShownTime } from "../core/time.js";

// One character per font pixel, 5 wide and 7 high: "#" is a lit pixel, "." is empty.
const DIGITS = {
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
};
const FONT_HEIGHT = 7;
// The space between 2 characters, in font pixels.
const CHARACTER_GAP = 1;
// The font is bold: each lit pixel also lights the pixel to its right, so each character is one
// font pixel wider than its picture.
const BOLD_EXTRA = 1;
// Each font pixel is 2 x 2 canvas pixels, so the shadow can sit half a font pixel to the lower right.
const CANVAS_PIXELS_PER_FONT_PIXEL = 2;
const DIGIT_COLOR = "#ffffff";
// A hard shadow keeps the clock easy to read on light scenes, like snow.
const SHADOW_COLOR = "rgba(0, 0, 0, 0.3)";

const clockCanvas = document.getElementById("clock-pixels");
const clockText = document.getElementById("clock-text");
let shownText = "";

// The width of a text in font pixels: each character and the gaps between them.
function getTextWidth(text) {
  let width = 0;
  for (const character of text) {
    width += DIGITS[character][0].length + BOLD_EXTRA + CHARACTER_GAP;
  }
  return width - CHARACTER_GAP;
}

// Draws the lit pixels of a text at an offset, in one color.
function drawText(clockCtx, text, offset, color) {
  clockCtx.fillStyle = color;
  let left = 0;
  for (const character of text) {
    const rows = DIGITS[character];
    rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          const x = (left + column) * CANVAS_PIXELS_PER_FONT_PIXEL + offset;
          const y = rowIndex * CANVAS_PIXELS_PER_FONT_PIXEL + offset;
          const boldWidth = (1 + BOLD_EXTRA) * CANVAS_PIXELS_PER_FONT_PIXEL;
          clockCtx.fillRect(x, y, boldWidth, CANVAS_PIXELS_PER_FONT_PIXEL);
        }
      }
    });
    left += rows[0].length + BOLD_EXTRA + CHARACTER_GAP;
  }
}

// Draws a text on the clock canvas: first the shadow, one canvas pixel to the lower right, then the
// digits. The canvas is 1 canvas pixel wider and higher than the text, for the shadow.
function drawClockText(text) {
  clockCanvas.width = getTextWidth(text) * CANVAS_PIXELS_PER_FONT_PIXEL + 1;
  clockCanvas.height = FONT_HEIGHT * CANVAS_PIXELS_PER_FONT_PIXEL + 1;
  const clockCtx = clockCanvas.getContext("2d");
  drawText(clockCtx, text, 1, SHADOW_COLOR);
  drawText(clockCtx, text, 0, DIGIT_COLOR);
}

function updateClock() {
  // The page time is the real time, unless the demo panel has moved or sped it up.
  const now = toShownTime(getPageTime());
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const seconds = now.getSeconds().toString().padStart(2, "0");

  const timeString = `${hours}:${minutes}:${seconds}`;
  // The canvas is drawn again only when the time on it changes.
  if (timeString === shownText) {
    return;
  }
  shownText = timeString;
  drawClockText(timeString);
  clockText.textContent = timeString;
}

updateClock();
// 10 times per second, so the seconds keep up when the demo speeds up the time.
setInterval(updateClock, 100);
