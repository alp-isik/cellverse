// The text next to the plus: the place, its time and its temperature.
import { KEEP_MS, getWeather } from "../data/weather.js";
import { formatTime } from "./clock.js";
import { createTemperature } from "./temperature.js";

const label = document.getElementById("place-label");
const [name, time, temperature] = label.querySelectorAll("span");
// The weather is asked only when the mouse rests, so a way over the globe asks nothing.
const REST_MS = 250;
const ROOM = { width: 220, height: 70 };

let shown = null;
let box = null;
let timer;
let askedAtMs = 0;

export function hideLabel() {
  label.classList.remove("is-on");
  clearTimeout(timer);
  shown = null;
  box = null;
}

// The part of the window that the text lies on, or null when it is hidden.
export const getLabelBox = () => box;

async function showTemperature(place) {
  askedAtMs = Date.now();
  const answer = await getWeather(place);
  if (shown === place) {
    temperature.replaceChildren(...(answer === null ? [] : [createTemperature(answer.degrees)]));
  }
}

// Runs each second, for a mouse that rests on a place.
export function updateLabel() {
  if (shown === null) {
    return;
  }
  const now = new Date();
  const text = formatTime(now, shown.zone);
  if (time.textContent !== text) {
    time.textContent = text;
  }
  if (!document.hidden && now.getTime() - askedAtMs >= KEEP_MS) {
    showTemperature(shown);
  }
}

// place: { latitude, longitude, zone } of the clock and the weather. text: how it is called.
export function showLabel(place, text, { x, y }, windowWidth) {
  label.style.transform = `translate(${x}px, ${y}px)`;
  label.classList.add("is-on");
  // At the right edge of the window the text goes to the other side.
  const isLeft = x > windowWidth - ROOM.width;
  label.classList.toggle("is-left", isLeft);
  const left = isLeft ? x - ROOM.width : x;
  box = { left, right: left + ROOM.width, top: y, bottom: y + ROOM.height };
  if (shown === place && name.textContent === text) {
    return;
  }
  name.textContent = text;
  if (shown === place) {
    return;
  }
  shown = place;
  time.textContent = formatTime(new Date(), place.zone);
  temperature.textContent = "";
  askedAtMs = Date.now();
  clearTimeout(timer);
  timer = setTimeout(() => showTemperature(place), REST_MS);
}
