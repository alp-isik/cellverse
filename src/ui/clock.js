// The clock on the page: it shows the page time (see time.js) in the shown time zone, as 15:45:12 or
// 3:45:12 PM in the visitor's own style or the time format pick (see visitor-format.js).
// The digits are bold pixel art (see pixel-font.js), drawn on a small canvas (#clock-pixels) that the page
// scales up. The time is also in #clock-text for screen readers.

import { getPageTime, toShownTime } from "../core/time.js";
import { drawPixelText } from "./pixel-font.js";
import { formatTimeOfDay } from "./visitor-format.js";

// Each font pixel is 2 x 2 canvas pixels, so the shadow sits half a font pixel to the lower right.
const CANVAS_PIXELS_PER_FONT_PIXEL = 2;

// In 12-hour time the hour has 1 or 2 digits. The drawn clock puts a blank as wide as a digit in
// front of "9:59:59 PM", so it is as wide as "12:00:00 PM" and does not move at 10:00.
const DIGIT_SPACE = "\u2007";

const clockCanvas = document.getElementById("clock-pixels");
const clockText = document.getElementById("clock-text");
let shownText = "";

function updateClock() {
  // The page time is the real time, unless the demo panel has moved or sped it up.
  const now = toShownTime(getPageTime());
  const timeString = formatTimeOfDay(now.getHours(), now.getMinutes(), now.getSeconds());
  // The canvas is drawn again only when the time on it changes.
  if (timeString === shownText) {
    return;
  }
  shownText = timeString;
  // The time format can change in the settings tab, so the longest time follows it.
  const longestTime = formatTimeOfDay(12, 0, 0);
  const drawnText = timeString.padStart(longestTime.length, DIGIT_SPACE);
  drawPixelText(clockCanvas, drawnText, CANVAS_PIXELS_PER_FONT_PIXEL, true);
  // "3:45:12 PM" is wider than "15:45:12": the page sizes the clock by its canvas (see styles.css).
  clockCanvas.style.setProperty("--clock-canvas-width", clockCanvas.width);
  clockText.textContent = timeString;
}

updateClock();
// 10 times per second, so the seconds keep up when the demo speeds up the time.
setInterval(updateClock, 100);
