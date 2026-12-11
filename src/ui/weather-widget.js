// The weather widget under the clock: the weather icon, the temperature, the weather in words and the
// wind. weather.js shows it when the weather changes, and every second.

import { getCurrentHour, getPageTime } from "../core/time.js";
import { getPlaceSunTimes, isSunUp } from "../background/sky/sun.js";
import { getMoonPhase } from "../background/sky/moon.js";
import { drawWeatherIcon } from "./weather-icon.js";
import { getWindSpeed } from "../background/weather/wind.js";
import { drawSmallText } from "./pixel-font.js";
import { formatTemperature, formatWindSpeed } from "./visitor-format.js";
import {
  getShownTemperature,
  getShownWeatherKind,
  getTestWeatherKind,
} from "../background/weather/weather.js";

// Each kind of weather in words, for the widget under the clock.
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

// Shows the weather icon, the temperature, the weather in words and the wind under the clock, once
// the real weather is known, or right away for a test weather (then without a temperature).
// It runs every second, so the icon changes to the moon when the night comes.
export function showWeatherWidget() {
  const widget = document.getElementById("weather-widget");
  const temperature = getShownTemperature();
  if (temperature === null && getTestWeatherKind() === null) {
    widget.hidden = true;
    return;
  }
  widget.hidden = false;

  const now = getPageTime();
  const sunTimes = getPlaceSunTimes(now);
  const isNight = !isSunUp(getCurrentHour(now), sunTimes);
  drawWeatherIcon(
    document.getElementById("weather-icon"),
    getShownWeatherKind(),
    isNight,
    getMoonPhase(now),
  );

  // The temperature, the weather in words and the wind, like "3°C  Clear, wind 4 km/h", in the
  // visitor's own units (see visitor-format.js). The place name is above the clock (see place-name.js).
  let weatherText =
    WEATHER_WORDS[getShownWeatherKind()] + ", wind " + formatWindSpeed(getWindSpeed());
  if (temperature !== null) {
    weatherText = formatTemperature(temperature) + "  " + weatherText;
  }
  // The text in the pixel font (see pixel-font.js), and as text for screen readers.
  drawSmallText(document.getElementById("weather-pixels"), weatherText);
  document.getElementById("weather-text").textContent = weatherText;
}
