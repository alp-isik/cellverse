// The Sky row of the World tab (see world-tab.js): the real weather, or a test weather (see weather.js).
// The keys are in panel.js: in the World tab, Up and Down step through the weather of this row.

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { getTestWeatherKind, isWeatherPossible } from "../../background/weather/weather.js";

const weatherButtons = document.querySelectorAll("[data-weather]");

// "" is the real weather, the others are for testing. A weather that never happens at the place has
// no button.
function setTestWeather(kind) {
  if (kind !== "" && !isWeatherPossible(kind)) {
    return;
  }
  if (kind === "") {
    setTestValue("weather", null);
  } else {
    setTestValue("weather", kind);
  }
  showSkyButtons();
}

// The weather in the Sky row now: "" for the real weather.
function getActiveWeather() {
  const kind = getTestWeatherKind();
  if (kind === null) {
    return "";
  }
  return kind;
}

// Up and Down in the World tab: the weather before or after the picked one in the Sky row, around at
// the ends. Only the weather that can happen at the place counts.
export function stepWeather(step) {
  const kinds = [...weatherButtons]
    .filter((button) => !button.hidden)
    .map((button) => button.dataset.weather);
  const index = kinds.indexOf(getActiveWeather());
  setTestWeather(kinds[(index + step + kinds.length) % kinds.length]);
}

// Lights the picked weather.
function showSkyButtons() {
  const activeWeather = getActiveWeather();
  weatherButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.weather === activeWeather));
  });
}

// A picked weather that the place does not have, like snow after a search for Singapore, goes back to
// the real one. Runs 5 times per second (see panel.js).
export function dropWeatherThePlaceLacks() {
  const testWeather = getTestValue("weather");
  if (testWeather !== null && !isWeatherPossible(testWeather)) {
    setTestValue("weather", null);
  }
}

// Only the weather that can happen at the place has a button. Runs 5 times per second (see
// showWorldTab in world-tab.js).
export function showSkyRow() {
  weatherButtons.forEach((button) => {
    button.hidden = button.dataset.weather !== "" && !isWeatherPossible(button.dataset.weather);
  });
  showSkyButtons();
}

export function startSkyRow() {
  weatherButtons.forEach((button) => {
    button.addEventListener("click", () => setTestWeather(button.dataset.weather));
  });
}
