// The weather in words: short in the title ("Clear 3°C"), and in full, with the wind, for a screen
// reader. weather.js shows it when the weather changes, and every second.

import { getWindSpeed } from "../world/weather/wind.js";
import { formatTemperature, formatWindSpeed } from "./visitor-format.js";
import {
  getShownTemperature,
  getShownWeatherKind,
  getTestWeatherKind,
} from "../world/weather/weather.js";

const WEATHER_WORDS = {
  clear: "Clear",
  cloudy: "Partly cloudy",
  overcast: "Overcast",
  fog: "Fog",
  rain: "Rain",
  snow: "Snow",
  storm: "Thunderstorm",
  hail: "Hail",
};

// True once the real weather is known, or right away for a picked weather (then without a temperature).
function isWeatherKnown() {
  if (getShownTemperature() !== null || getTestWeatherKind() !== null) {
    return true;
  }
  return false;
}

// The weather for the title, like "Clear 3°C", in the visitor's own units (see visitor-format.js), or "" while it is
// not known.
export function getTitleWeather() {
  if (!isWeatherKnown()) {
    return "";
  }
  const words = WEATHER_WORDS[getShownWeatherKind()];
  const temperature = getShownTemperature();
  return temperature === null ? words : `${words} ${formatTemperature(temperature)}`;
}

export function showWeatherLine() {
  const readerText = document.getElementById("weather-text");
  const text = isWeatherKnown()
    ? `${getTitleWeather()}, wind ${formatWindSpeed(getWindSpeed())}`
    : "";
  if (readerText.textContent !== text) {
    readerText.textContent = text;
  }
}
