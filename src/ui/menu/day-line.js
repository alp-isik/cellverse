// The hour as a line of the day: dots by night, a line in the color of the sun by day, and the sun or the moon on it at
// the hour. It is only the picture: the slider over it takes the mouse, the finger and the keys (see hour-slider.js).

import { wrapHour } from "../../world/sky/sun.js";

const NAMESPACE = "http://www.w3.org/2000/svg";
const HEIGHT = 58;
const LINE_Y = 32;
// The room on both sides of the line, in CSS pixels, for the sun at midnight.
export const LINE_EDGE = 14;
// An hour under the line stays away from the time of a sunrise or a sunset, also with bigger letters.
const LEAST_GAP_REM = 2.75;

const holder = document.getElementById("day-line");
const picture = make("svg", { "aria-hidden": "true" });
holder.prepend(picture);
let shownKey = "";

function make(name, attributes, text) {
  const element = document.createElementNS(NAMESPACE, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

// The parts of the day with the sun up, as [from, to] hours from 0 to 24. Near the poles a sunset can be after
// midnight: then the day has 2 parts.
export function getDayParts({ sunrise, sunset, polar }) {
  if (polar === "day") {
    return [[0, 24]];
  }
  if (polar === "night") {
    return [];
  }
  const from = wrapHour(sunrise);
  const to = wrapHour(sunset);
  if (from < to) {
    return [[from, to]];
  }
  return [
    [0, to],
    [from, 24],
  ];
}

// hour: the hour now. sunTimes: see getSunTimes in world/sky/sun.js. isDay: true while the sun is up. formatHour gives
// a time like "05:20", and formatMark an hour like "6".
export function showDayLine(hour, sunTimes, isDay, { formatHour, formatMark }) {
  const width = holder.clientWidth;
  const now = formatHour(hour);
  const key = [
    now,
    width,
    sunTimes.sunrise,
    sunTimes.sunset,
    sunTimes.polar,
    formatMark(18),
  ].join();
  if (key === shownKey || width === 0) {
    return;
  }
  shownKey = key;
  const toX = (at) => LINE_EDGE + ((width - 2 * LINE_EDGE) * at) / 24;
  const parts = [make("line", { x1: toX(0), x2: toX(24), y1: LINE_Y, y2: LINE_Y, class: "night" })];
  for (const [from, to] of getDayParts(sunTimes)) {
    parts.push(make("line", { x1: toX(from), x2: toX(to), y1: LINE_Y, y2: LINE_Y, class: "day" }));
  }
  const edges = sunTimes.polar === null ? [sunTimes.sunrise, sunTimes.sunset].map(wrapHour) : [];
  for (const at of edges) {
    const x = toX(at);
    parts.push(make("path", { d: `M ${x - 5} ${LINE_Y} a 5 5 0 0 1 10 0 z`, class: "edge" }));
    const textX = Math.min(width - LINE_EDGE - 18, Math.max(LINE_EDGE + 18, x));
    parts.push(make("text", { x: textX, y: HEIGHT - 4, class: "sun" }, formatHour(at)));
  }
  const leastGap = LEAST_GAP_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
  for (let mark = 0; mark <= 24; mark += 6) {
    if (edges.every((at) => Math.abs(toX(mark) - toX(at)) > leastGap)) {
      const end = { 0: "first", 24: "last" }[mark] ?? "";
      parts.push(make("text", { x: toX(mark), y: HEIGHT - 4, class: end }, formatMark(mark)));
    }
  }
  const x = toX(hour);
  parts.push(make("circle", { cx: x, cy: LINE_Y, r: 13, class: "halo" }));
  if (isDay) {
    parts.push(make("circle", { cx: x, cy: LINE_Y, r: 8, class: "disc sun" }));
  } else {
    const moon = `M ${x + 2.4} ${LINE_Y - 7.6} a 8 8 0 1 0 5.4 9.8 a 6.6 6.6 0 0 1 -5.4 -9.8 z`;
    parts.push(make("path", { d: moon, class: "disc moon" }));
  }
  const nowX = Math.min(width - LINE_EDGE - 26, Math.max(LINE_EDGE + 26, x));
  parts.push(make("text", { x: nowX, y: 13, class: "now" }, now));
  picture.setAttribute("viewBox", `0 0 ${width} ${HEIGHT}`);
  picture.replaceChildren(...parts);
}
