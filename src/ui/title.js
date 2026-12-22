// The title: like in the first seconds of a film, the time stands in thin lines in the lower left corner, and under it
// the place and the weather in capitals. The seconds show only while the mouse or the keyboard is on the time, or after
// a tap. The place is the way into the city search (see city-search.js).
// It is drawn on 2 canvases: the shade behind the text (title-shade.js), and the text. 3 parts for the mouse and for a
// screen reader lie on them: the time (#clock), the place (#place) and the weather (#weather-text).

import { getPageTime, toShownTime } from "../core/time.js";
import { place } from "../place/place.js";
import { getCoverScale } from "../world/drawing/canvas.js";
import { DIGIT_STEP, TIME_HEIGHT, TIME_WIDTH, getTimePixels } from "./hairline-time.js";
import { drawSpacedText, measureSpacedText } from "./pixel-font.js";
import { shortenPlaceName } from "./place-name.js";
import { placeShade } from "./title-shade.js";
import { formatTimeOfDay } from "./visitor-format.js";
import { getTitleWeather } from "./weather-line.js";

const TEXT_COLOR = "#fff6e4";
const SHADOW_COLOR = "rgb(8 12 28 / 0.75)";
// The canvas has 2 pixels for a unit of the picture, and a pixel of the small letters is one unit.
const PIXELS_PER_UNIT = 2;
// All in units. A window that shows less than NARROW of the picture, like an upright phone, gets a line for each part.
const NARROW = 300;
const LINE_HEIGHT = 12;
const CAPITALS = 7;
// From the time to its small letters (the seconds, AM and PM), and between the place and the weather.
const SMALL_GAP = 8;
const PART_GAP = 21;

const title = document.getElementById("title");
const textCanvas = document.getElementById("title-text");
const clockButton = document.getElementById("clock");
const clockText = document.getElementById("clock-text");
const placeButton = document.getElementById("place");

let hasSeconds = false;
let shownText = "";
let shownTitle = "";

// The time as the title shows it: { time: "15:45" or " 3:45", period: "", "AM" or "PM", seconds }.
export function getTitleTime(hours, minutes, seconds) {
  const [time, period = ""] = formatTimeOfDay(hours, minutes).split(" ");
  return { time: time.padStart(5, " "), period, seconds: String(seconds).padStart(2, "0") };
}

// Breaks a text into lines that fit a width, between its words. A word that is too long keeps its line.
export function breakLines(text, width, gap) {
  const lines = [];
  for (const word of text.split(" ")) {
    const longer = lines.length === 0 ? word : `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && measureSpacedText(longer, gap) <= width) {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

// Where everything goes, in units from the left and top edge of the window: { gap, lines, time, clock, place }. Each of
// the lines is { text, x, y }.
function layOut({ size, placeName, weather }) {
  const isNarrow = size.width < NARROW;
  const margin = isNarrow ? 12 : 20;
  const gap = isNarrow ? 2 : 3;
  // The menu button keeps the lower right corner.
  const room = size.width - 2 * margin - (isNarrow ? 30 : 60);
  const isOneLine =
    measureSpacedText(placeName, gap) + PART_GAP + measureSpacedText(weather, gap) <= room;
  const placeLines = breakLines(placeName, room, gap);
  const weatherLines = weather === "" ? [] : breakLines(weather, room, gap);
  const rows = isOneLine ? 1 : placeLines.length + weatherLines.length;
  const firstRow = size.height - margin - (rows - 1) * LINE_HEIGHT - CAPITALS;
  const timeTop = firstRow - LINE_HEIGHT - TIME_HEIGHT / PIXELS_PER_UNIT;
  const lines = placeLines.map((text, i) => ({
    text,
    x: margin,
    y: firstRow + i * LINE_HEIGHT,
  }));
  const placeWidth = Math.max(...lines.map(({ text }) => measureSpacedText(text, gap)));
  const placeBox = {
    x: margin,
    y: firstRow,
    width: placeWidth,
    height: placeLines.length * LINE_HEIGHT - LINE_HEIGHT + CAPITALS,
  };
  if (isOneLine) {
    lines.push({ text: weather, x: margin + placeWidth + PART_GAP, y: firstRow });
  } else {
    weatherLines.forEach((text, i) => {
      lines.push({ text, x: margin, y: firstRow + (placeLines.length + i) * LINE_HEIGHT });
    });
  }
  return {
    gap,
    lines,
    time: { x: margin, y: timeTop },
    clock: {
      x: margin,
      y: timeTop,
      width: TIME_WIDTH / PIXELS_PER_UNIT + SMALL_GAP + measureSpacedText("00", gap),
      height: TIME_HEIGHT / PIXELS_PER_UNIT,
    },
    place: placeBox,
  };
}

function drawTime(ctx, pixels, x, y) {
  for (const [offset, color] of [
    [2, SHADOW_COLOR],
    [0, TEXT_COLOR],
  ]) {
    ctx.fillStyle = color;
    for (const pixel of pixels) {
      ctx.fillRect(x + pixel.x + offset, y + pixel.y + offset, 1, 1);
    }
  }
}

function drawTitle(layout, { time, period, seconds }, size) {
  textCanvas.width = Math.ceil(size.width * PIXELS_PER_UNIT);
  textCanvas.height = Math.ceil(size.height * PIXELS_PER_UNIT);
  const ctx = textCanvas.getContext("2d");
  // A blank first digit would leave a hole at the left edge.
  const shift = time.startsWith(" ") ? DIGIT_STEP : 0;
  const left = Math.round(layout.time.x * PIXELS_PER_UNIT) - shift;
  const top = Math.round(layout.time.y * PIXELS_PER_UNIT);
  drawTime(ctx, getTimePixels(time), left, top);
  const look = { color: TEXT_COLOR, shadow: SHADOW_COLOR, gap: layout.gap, size: PIXELS_PER_UNIT };
  const smallLeft = left + TIME_WIDTH + SMALL_GAP * PIXELS_PER_UNIT;
  drawSpacedText(ctx, period, smallLeft, top, look);
  if (hasSeconds) {
    const bottom = top + TIME_HEIGHT - CAPITALS * PIXELS_PER_UNIT;
    drawSpacedText(ctx, seconds, smallLeft, bottom, look);
  }
  for (const { text, x, y } of layout.lines) {
    drawSpacedText(ctx, text, x * PIXELS_PER_UNIT, Math.round(y * PIXELS_PER_UNIT), look);
  }
}

// Puts a button over a box of the title. room: how far it reaches past the text, in units, for a finger.
function placeOver(button, box, scale, room) {
  const style = {
    left: (box.x - room) * scale,
    top: (box.y - room) * scale,
    width: (box.width + 2 * room) * scale,
    height: (box.height + 2 * room) * scale,
  };
  for (const [name, value] of Object.entries(style)) {
    button.style[name] = `${value}px`;
  }
}

// Draws the title again when something in it changed. Also after a pick in the menu or the city search, so it follows at
// once.
export function updateTitle() {
  // The page time is the real time, unless the menu has moved or sped it up.
  const now = toShownTime(getPageTime());
  const wholeTime = formatTimeOfDay(now.getHours(), now.getMinutes(), now.getSeconds());
  if (wholeTime !== shownText) {
    shownText = wholeTime;
    clockText.textContent = wholeTime;
  }
  const time = getTitleTime(now.getHours(), now.getMinutes(), now.getSeconds());
  const scale = getCoverScale();
  const size = { width: window.innerWidth / scale, height: window.innerHeight / scale };
  const placeName = shortenPlaceName(place.name).toLocaleUpperCase("en");
  const weather = getTitleWeather().toLocaleUpperCase("en");
  const secondsPart = hasSeconds ? time.seconds : "";
  const key = [time.time, time.period, secondsPart, placeName, weather, scale, size.width].join();
  if (key === shownTitle && textCanvas.height === Math.ceil(size.height * PIXELS_PER_UNIT)) {
    return;
  }
  shownTitle = key;
  const layout = layOut({ size, placeName, weather });
  drawTitle(layout, time, size);
  placeOver(clockButton, layout.clock, scale, 0);
  placeOver(placeButton, layout.place, scale, 4);
  // The city search opens over the time.
  title.style.setProperty("--search-left", `${layout.time.x * scale}px`);
  title.style.setProperty("--search-bottom", `${(size.height - layout.time.y + 6) * scale}px`);
  const last = layout.lines.at(-1);
  const linesWidth = Math.max(
    ...layout.lines.map(({ text, x }) => x + measureSpacedText(text, layout.gap)),
  );
  placeShade(
    [
      { ...layout.clock, y: layout.clock.y - 2, height: layout.clock.height + 4 },
      {
        x: layout.place.x,
        y: layout.place.y - 2,
        width: linesWidth - layout.place.x,
        height: last.y + CAPITALS - layout.place.y + 4,
      },
    ],
    { ...size, scale },
  );
}

function setSeconds(isShown) {
  hasSeconds = isShown;
  updateTitle();
}

// With no hover, a tap shows the seconds, and the next one, here or elsewhere, hides them.
function startSeconds() {
  clockButton.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      setSeconds(true);
    }
  });
  clockButton.addEventListener("pointerleave", () => {
    setSeconds(document.activeElement === clockButton);
  });
  clockButton.addEventListener("focus", () => setSeconds(true));
  clockButton.addEventListener("blur", () => setSeconds(false));
}

startSeconds();
updateTitle();
// 10 times per second, so the title keeps up when the menu speeds up the time.
setInterval(updateTitle, 100);
window.addEventListener("resize", updateTitle);
