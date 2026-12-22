// Where everything in the title goes (see title.js), and how it writes the time.

import { TIME_HEIGHT, TIME_WIDTH } from "./hairline-time.js";
import { measureSpacedText } from "./pixel-font.js";
import { formatTimeOfDay } from "./visitor-format.js";

// The canvas of the title has 2 pixels for a unit of the picture.
export const PIXELS_PER_UNIT = 2;
// All in units. A window that shows less than NARROW of the picture, like an upright phone, gets a line for each part.
const NARROW = 300;
const LINE_HEIGHT = 12;
export const CAPITALS = 7;
// From the time to its small letters (the seconds, AM and PM), and between the place and the weather.
export const SMALL_GAP = 8;
const PART_GAP = 21;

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
export function layOut({ size, placeName, weather }) {
  const isNarrow = size.width < NARROW;
  const margin = isNarrow ? 12 : 20;
  const gap = isNarrow ? 2 : 3;
  // The menu button keeps the lower right corner, and in a wide window the arrows through the scenes stand beside it.
  const room = size.width - 2 * margin - (isNarrow ? 30 : 110);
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
