// The text next to the plus: the place, its time and its temperature. Or next to the dot that a press would open: what it shows.
import { createWeatherWatch } from "../data/weather.js";
import { isFilm } from "../films/films.js";
import { nameAlone } from "../places/places.js";
import { formatTime } from "./clock.js";
import { createTemperature } from "./temperature.js";

const label = document.getElementById("place-label");
const [name, time, temperature, count] = label.querySelectorAll("span");
// The weather is asked only when the mouse rests, so a way over the globe asks nothing.
const REST_MS = 250;
const ROOM = { width: 220, height: 70 };
// The label of a dot: so far from its middle, and from the edge of the window.
const BESIDE = 14;
const EDGE = 12;

let shown = null;
let box = null;
let timer;

export function hideLabel() {
  label.classList.remove("is-on");
  clearTimeout(timer);
  weather.watch(null);
  shown = null;
  box = null;
}

// The part of the window that the text lies on, or null when it is hidden.
export const getLabelBox = () => box;

const weather = createWeatherWatch((answer) =>
  temperature.replaceChildren(...(answer === null ? [] : [createTemperature(answer.degrees)])),
);

// Runs each second, for a mouse that rests on a place.
export function updateLabel() {
  if (shown === null) {
    return;
  }
  const text = formatTime(new Date(), shown.zone);
  if (time.textContent !== text) {
    time.textContent = text;
  }
  weather.update();
}

// Gives true when the text is a new one.
function write(place, text) {
  const isNew = name.textContent !== text;
  if (isNew) {
    name.textContent = text;
  }
  if (shown === place) {
    return isNew;
  }
  shown = place;
  time.textContent = formatTime(new Date(), place.zone);
  temperature.textContent = "";
  weather.watch(null);
  clearTimeout(timer);
  timer = setTimeout(() => weather.watch(place), REST_MS);
  return true;
}

// place: { latitude, longitude, zone } of the clock and the weather. text: how it is called.
export function showLabel(place, text, { x, y }, windowWidth) {
  label.style.transform = `translate(${x}px, ${y}px)`;
  label.classList.add("is-on");
  label.classList.remove("is-for-dot");
  count.textContent = "";
  // At the right edge of the window the text goes to the other side.
  const isLeft = x > windowWidth - ROOM.width;
  label.classList.toggle("is-left", isLeft);
  const left = isLeft ? x - ROOM.width : x;
  box = { left, right: left + ROOM.width, top: y, bottom: y + ROOM.height };
  write(place, text);
}

const clamp = (number, least, most) => Math.max(least, Math.min(most, number));

// Where a label of this size stands: { left, top }. dot: the point it belongs to. hand: { x, y, reach }, that it never lies under. It
// stands right of the dot, else left, above or under it, and never outside of the window.
export function findLabelSpot({ width, height }, dot, hand, windowSize) {
  const right = windowSize.width - width - EDGE;
  const bottom = windowSize.height - height - EDGE;
  const [middle, center] = [dot.x - width / 2, dot.y - height / 2];
  const spots = [
    [dot.x + BESIDE, center],
    [dot.x - BESIDE - width, center],
    [middle, dot.y - BESIDE - height],
    [middle, dot.y + BESIDE],
    [middle, hand.y - hand.reach - height],
    [middle, hand.y + hand.reach],
  ].map(([x, y]) => ({ left: clamp(x, EDGE, right), top: clamp(y, EDGE, bottom) }));
  const isFree = ({ left, top }, { x, y }, reach) =>
    x < left - reach || x > left + width + reach || y < top - reach || y > top + height + reach;
  const free = spots.filter((spot) => isFree(spot, hand, hand.reach - 1));
  return free.find((spot) => isFree(spot, dot, BESIDE - 1)) ?? free[0] ?? spots[0];
}

let labelSize = null;

// "3 cameras here", or nothing for one alone.
export function describeCamerasHere(here) {
  const kind = here.every(isFilm) ? "live videos" : "cameras";
  return here.length > 1 ? `${here.length} ${kind} here` : "";
}

// here: all cameras of the dot. camera: the one that a press would open. dot and hand: as in findLabelSpot.
export function showDotLabel(here, camera, dot, hand, { width, height, seat }) {
  const wasForDot = label.classList.contains("is-for-dot");
  label.classList.add("is-on", "is-for-dot");
  label.classList.remove("is-left");
  const text = [nameAlone(camera), camera.spot].filter(Boolean).join(" - ");
  const words = describeCamerasHere(here);
  const isNewCount = count.textContent !== words;
  count.textContent = words;
  // The page is asked for the size only when the text is a new one.
  if (write(camera, text) || isNewCount || !wasForDot) {
    labelSize = { width: label.offsetWidth, height: label.offsetHeight };
  }
  const room = { width: Math.min(width, seat.roomWidth), height };
  const { left, top } = findLabelSpot(labelSize, dot, hand, room);
  label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  box = { left, right: left + labelSize.width, top, bottom: top + labelSize.height };
}
