// The weather in words, with an icon: short in the title ("Clear 3°C"), and in full, with the wind, for a screen
// reader. weather.js shows it when the weather changes, and every second.

import { getCurrentHour, getPageTime } from "../core/time.js";
import { getPlaceSunTimes, isSunUp } from "../world/sky/sun.js";
import { showWeatherIcon } from "./weather-icon.js";
import { getWindSpeed } from "../world/weather/wind.js";
import { formatTemperature, formatWindSpeed } from "./visitor-format.js";
import {
  getShownTemperature,
  getShownWeatherKind,
  getTestWeatherKind,
} from "../world/weather/weather.js";

// As people say them. The Weather row in the menu has the same words, only shorter for a thunderstorm: Storm.
export const WEATHER_WORDS = {
  clear: "Clear",
  cloudy: "Partly cloudy",
  overcast: "Cloudy",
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

// It runs every second, so the icon changes to the moon when the night comes.
export function showWeatherLine() {
  const readerText = document.getElementById("weather-text");
  const isKnown = isWeatherKnown();
  const text = isKnown ? `${getTitleWeather()}, wind ${formatWindSpeed(getWindSpeed())}` : "";
  if (readerText.textContent !== text) {
    readerText.textContent = text;
  }
  if (!isKnown) {
    return;
  }
  const now = getPageTime();
  const isNight = !isSunUp(getCurrentHour(now), getPlaceSunTimes(now));
  const icon = document.querySelector("#weather-line .weather-icon");
  showWeatherIcon(icon, getShownWeatherKind(), isNight);
}
