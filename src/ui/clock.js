// The clock on the page: it shows the page time (see time.js) as HH:MM:SS, in the shown time zone.
// The digits are bold pixel art (see pixel-font.js), drawn on a small canvas (#clock-pixels) that the page
// scales up. The time is also in #clock-text for screen readers.

import { getPageTime, toShownTime } from "../core/time.js";
import { drawPixelText } from "./pixel-font.js";

// Each font pixel is 2 x 2 canvas pixels, so the shadow sits half a font pixel to the lower right.
const CANVAS_PIXELS_PER_FONT_PIXEL = 2;

const clockCanvas = document.getElementById("clock-pixels");
const clockText = document.getElementById("clock-text");
let shownText = "";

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
  drawPixelText(clockCanvas, timeString, CANVAS_PIXELS_PER_FONT_PIXEL, true);
  clockText.textContent = timeString;
}

updateClock();
// 10 times per second, so the seconds keep up when the demo speeds up the time.
setInterval(updateClock, 100);
