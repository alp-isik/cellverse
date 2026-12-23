// The Weather row of the menu: the real weather, or one to look at (see world/weather/weather.js), each with its icon by day or
// at night. The keys Up and Down step through it (see menu.js).

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { getTestWeatherKind, isWeatherPossible } from "../../world/weather/weather.js";
import { showWeatherIcon } from "../weather-icon-lines.js";

const weatherButtons = [...document.querySelectorAll("[data-weather]")];

// "" is the real weather. A weather that never happens at the place has no button.
function setTestWeather(kind) {
  setTestValue("weather", kind === "" ? null : kind);
  showPickedWeather();
}

// The picked weather: "" for the real one.
function getPickedWeather() {
  return getTestWeatherKind() ?? "";
}

// The weather before or after the picked one, around at the ends.
export function stepWeather(step) {
  const kinds = weatherButtons
    .map((button) => button.dataset.weather)
    .filter((kind) => kind === "" || isWeatherPossible(kind));
  const index = kinds.indexOf(getPickedWeather());
  setTestWeather(kinds[(index + step + kinds.length) % kinds.length]);
}

function showPickedWeather() {
  const picked = getPickedWeather();
  weatherButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.weather === picked));
  });
}

// A picked weather that the place does not have, like snow after a search for Singapore, goes back to the real one. Runs 5
// times a second (see menu.js).
export function dropWeatherThePlaceLacks() {
  const testWeather = getTestValue("weather");
  if (testWeather !== null && !isWeatherPossible(testWeather)) {
    setTestValue("weather", null);
  }
}

// Runs 5 times a second while the menu is open (see menu.js).
export function showWeatherRow(isNight) {
  weatherButtons.forEach((button) => {
    const { weather } = button.dataset;
    if (weather === "") {
      return;
    }
    button.hidden = !isWeatherPossible(weather);
    showWeatherIcon(button.querySelector(".weather-icon"), weather, isNight);
  });
  showPickedWeather();
}

export function startWeatherRow() {
  weatherButtons.forEach((button) => {
    button.addEventListener("click", () => setTestWeather(button.dataset.weather));
  });
}
