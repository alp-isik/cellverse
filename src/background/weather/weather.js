// The weather: the real weather at the page's place (place in place/place.js), from the free Open-Meteo API
// (no key). It asks again every WEATHER_REFRESH_MINUTES. The weather is separate from the season,
// so a winter day can be clear and a summer day can be rainy.
// For testing, ?weather=rain in the address (or the Weather row in the demo panel) picks a weather.
// Without the network, the weather stays clear.

import { isObject } from "../../core/checks.js";
import { getTestValue } from "../../core/test-values.js";
import { isWeatherPossibleAt } from "../../place/climate.js";
import { getCurrentHour, getPageTime } from "../../core/time.js";
import { mixColors } from "../drawing/colors.js";
import { getSunDate, getSunTimes, isSunUp } from "../sky/sun.js";
import { findMissingPlaceName, place } from "../../place/place.js";
import { getMoonPhase } from "../sky/moon.js";
import { drawRain } from "./rain.js";
import { drawSnow } from "./snow.js";
import { drawFog } from "./fog.js";
import { drawLightningFlash } from "./thunder.js";
import { drawWeatherIcon } from "../../ui/weather-icon.js";
import { getWindSpeed } from "./wind.js";
import { drawSmallText } from "../../ui/pixel-font.js";
import { getRetryWaitSeconds } from "../../core/retry-wait.js";

const WEATHER_REFRESH_MINUTES = 15;
// After a failed request, the weather is asked again before the next refresh (see core/retry-wait.js).
// The waiting retry, or null. Only one retry waits at a time.
let retryTimer = null;
let failuresInRow = 0;

function retrySoon() {
  failuresInRow += 1;
  if (retryTimer !== null) {
    return;
  }
  const waitSeconds = Math.min(getRetryWaitSeconds(failuresInRow), WEATHER_REFRESH_MINUTES * 60);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    refreshWeather();
  }, waitSeconds * 1000);
}

// How each kind of weather looks. cloudCover goes from 0 (clear) to 1 (overcast). rain, snow and
// fog go from 0 (none) to 1 (heavy). thunder is true in a storm. wind is the wind speed in km/h
// for the test weather (see wind.js). The real weather uses the real wind.
export const WEATHER_LOOKS = {
  clear: { cloudCover: 0, rain: 0, snow: 0, fog: 0, thunder: false, wind: 5 },
  cloudy: { cloudCover: 0.5, rain: 0, snow: 0, fog: 0, thunder: false, wind: 10 },
  overcast: { cloudCover: 1, rain: 0, snow: 0, fog: 0, thunder: false, wind: 10 },
  fog: { cloudCover: 0.7, rain: 0, snow: 0, fog: 1, thunder: false, wind: 3 },
  rain: { cloudCover: 1, rain: 0.6, snow: 0, fog: 0, thunder: false, wind: 20 },
  snow: { cloudCover: 0.9, rain: 0, snow: 0.7, fog: 0, thunder: false, wind: 15 },
  storm: { cloudCover: 1, rain: 1, snow: 0, fog: 0, thunder: true, wind: 45 },
};

// Each kind of weather in words, for the widget under the clock.
const WEATHER_WORDS = {
  clear: "Clear",
  cloudy: "Partly cloudy",
  overcast: "Overcast",
  fog: "Fog",
  rain: "Rain",
  snow: "Snow",
  storm: "Thunderstorm",
};

// The weather now. temperature is in degrees C, and null until the first answer comes.
// windSpeed is in km/h.
export const weather = { kind: "clear", temperature: null, windSpeed: 0 };

// Turns a weather code from Open-Meteo (the WMO codes) into one of the kinds in WEATHER_LOOKS.
function getWeatherKind(code) {
  if (code <= 1) {
    return "clear";
  }
  if (code === 2) {
    return "cloudy";
  }
  if (code === 3) {
    return "overcast";
  }
  if (code === 45 || code === 48) {
    return "fog";
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "snow";
  }
  if (code >= 95) {
    return "storm";
  }
  // Drizzle (51 to 57), rain (61 to 67) and rain showers (80 to 82).
  return "rain";
}

// True when the weather kind can happen at the shown place, or while its climate is not known
// (see climate.js). No snow in Singapore. The real weather always shows.
export function isWeatherPossible(kind) {
  return isWeatherPossibleAt(place.latitude, place.longitude, kind);
}

// The weather kind from ?weather= in the address, or null when there is none, or when it never
// happens at the place.
export function getTestWeatherKind() {
  const testKind = getTestValue("weather");
  if (Object.hasOwn(WEATHER_LOOKS, testKind) && isWeatherPossible(testKind)) {
    return testKind;
  }
  return null;
}

// The kind of weather to show: the test weather, or the real one.
function getShownWeatherKind() {
  const testKind = getTestWeatherKind();
  if (testKind !== null) {
    return testKind;
  }
  return weather.kind;
}

export function getWeatherLook() {
  return WEATHER_LOOKS[getShownWeatherKind()];
}

// The place the weather in `weather` is for, like "59.91,10.75", or null while there is none.
let weatherPlaceKey = null;

// The shown place rounded to about 1 km, which is enough for the weather, like "59.91,10.75".
function getWeatherPlaceKey() {
  return place.latitude.toFixed(2) + "," + place.longitude.toFixed(2);
}

// No real weather: clear, with the widget hidden until the next answer comes.
function clearWeather() {
  weather.kind = "clear";
  weather.temperature = null;
  weather.windSpeed = 0;
  weatherPlaceKey = null;
  showWeatherWidget();
}

// Asks Open-Meteo for the weather now. If the network or the API fails, the last weather stays, and it
// asks again in a minute. On a new place, the weather of the old place goes at once, so it does not
// show there while the answer is on its way, or when it fails.
export async function refreshWeather() {
  // The name of the own place can be missing after a failure. Each refresh asks again (see place.js).
  findMissingPlaceName();
  const placeKey = getWeatherPlaceKey();
  if (placeKey !== weatherPlaceKey) {
    clearWeather();
  }
  const params = new URLSearchParams({
    latitude: place.latitude.toFixed(2),
    longitude: place.longitude.toFixed(2),
    current: "temperature_2m,weather_code,wind_speed_10m",
  });
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params.toString());
    if (!response.ok) {
      retrySoon();
      return;
    }
    const answer = await response.json();
    // The page moved to another place while the answer was on its way, so it is for the old place.
    if (getWeatherPlaceKey() !== placeKey) {
      return;
    }
    // Open-Meteo can answer with null for a value it has no data for. Then the last weather stays.
    if (!isUsableWeatherAnswer(answer)) {
      retrySoon();
      return;
    }
    weather.kind = getWeatherKind(answer.current.weather_code);
    weather.temperature = answer.current.temperature_2m;
    weather.windSpeed = answer.current.wind_speed_10m;
    weatherPlaceKey = placeKey;
    failuresInRow = 0;
    showWeatherWidget();
  } catch (error) {
    // No network, or a broken answer. The last weather stays, and the clock asks again soon.
    retrySoon();
  }
}

// True when the answer has the 3 values the page shows, each a number.
function isUsableWeatherAnswer(answer) {
  if (!isObject(answer) || !isObject(answer.current)) {
    return false;
  }
  const { temperature_2m, weather_code, wind_speed_10m } = answer.current;
  if (!Number.isFinite(temperature_2m) || !Number.isFinite(weather_code) || !Number.isFinite(wind_speed_10m)) {
    return false;
  }
  return true;
}

// A test temperature must be in this range, in degrees C: about the coldest and the hottest ever
// measured on Earth.
const LOWEST_TEST_TEMPERATURE = -90;
const HIGHEST_TEST_TEMPERATURE = 60;

// True for a number in the range above.
function isPossibleTemperature(temperature) {
  if (Number.isNaN(temperature) || temperature < LOWEST_TEST_TEMPERATURE || temperature > HIGHEST_TEST_TEMPERATURE) {
    return false;
  }
  return true;
}

// The temperature to show: from ?temperature= in the address (for the screenshots and the GIF, which
// have no network), or the real one. null while it is not known. A test temperature that is not a
// number, or out of the range above, is left out.
export function getShownTemperature() {
  const testText = getTestValue("temperature");
  // Number("") is 0, so an empty ?temperature= would show 0°C.
  if (testText !== null && testText.trim() !== "" && isPossibleTemperature(Number(testText))) {
    return Number(testText);
  }
  return weather.temperature;
}

// Shows the weather icon, the temperature, the weather in words and the wind under the clock, once
// the real weather is known, or right away for a test weather (then without a temperature).
// It runs every second, so the icon changes to the moon when the night comes.
function showWeatherWidget() {
  const widget = document.getElementById("weather-widget");
  const temperature = getShownTemperature();
  if (temperature === null && getTestWeatherKind() === null) {
    widget.hidden = true;
    return;
  }
  widget.hidden = false;

  const now = getPageTime();
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  const isNight = !isSunUp(getCurrentHour(now), sunTimes);
  drawWeatherIcon(document.getElementById("weather-icon"), getShownWeatherKind(), isNight, getMoonPhase(now));

  // The temperature, the weather in words and the wind, like "3°C  Clear, wind 4 km/h". The place name
  // is above the clock (see place-name.js).
  let weatherText = WEATHER_WORDS[getShownWeatherKind()] + ", wind " + Math.round(getWindSpeed()) + " km/h";
  if (temperature !== null) {
    weatherText = `${Math.round(temperature)}°C  ` + weatherText;
  }
  // The text in the pixel font (see pixel-font.js), and as text for screen readers.
  drawSmallText(document.getElementById("weather-pixels"), weatherText);
  document.getElementById("weather-text").textContent = weatherText;
}

// The sky colors with the weather in them. Clouds make the sky and the ground greyer and a bit
// darker, by day more than by night. Under a full cover, the sun, the moon and their reflection are
// hidden. starBrightness stays, because the lights (lighthouse, windows) use it to know it is dark.
const OVERCAST_SKY_COLOR = "#8d96a3";
const OVERCAST_GROUND_TINT = "#5f6873";

// lightVisibility is how clearly the sun or the moon shows: 1 in a clear sky. Clouds dim it a bit, and
// fog makes it a pale disc. lightStrength (see moon.js) is how strong its reflection is: clouds make it
// weaker, and fog hides it.
export function addWeatherToSky(skyColors) {
  const look = getWeatherLook();
  if (look.cloudCover === 0) {
    return { ...skyColors, lightVisibility: 1 };
  }
  // At night the sky is dark anyway, so the clouds change it less.
  const dayShare = 1 - skyColors.starBrightness;
  const greyAmount = look.cloudCover * (0.25 + 0.4 * dayShare);
  return {
    ...skyColors,
    bands: skyColors.bands.map((color) => mixColors(color, OVERCAST_SKY_COLOR, greyAmount)),
    cloud: mixColors(skyColors.cloud, OVERCAST_SKY_COLOR, greyAmount),
    cloudLight: mixColors(skyColors.cloudLight, OVERCAST_SKY_COLOR, greyAmount),
    cloudShadow: mixColors(skyColors.cloudShadow, OVERCAST_SKY_COLOR, greyAmount),
    tint: mixColors(skyColors.tint, OVERCAST_GROUND_TINT, look.cloudCover * dayShare),
    // Rain makes the ground wet, so a bit darker still.
    tintAmount: Math.min(0.8, skyColors.tintAmount + (look.cloudCover * 0.25 + look.rain * 0.1) * dayShare),
    isLightHidden: look.cloudCover >= 0.9,
    lightVisibility: 1 - 0.3 * look.cloudCover - 0.4 * look.fog,
    lightStrength: skyColors.lightStrength * (1 - 0.5 * look.cloudCover) * (1 - look.fog),
  };
}

// Clouds hide the stars, but the night is as dark as before.
export function getVisibleStarBrightness(skyColors) {
  return skyColors.starBrightness * (1 - getWeatherLook().cloudCover);
}

// Fog, rain, snow and the lightning flash are in front of everything, so they are drawn on the screen
// after the world. The lightning bolt is in the sky (see thunder.js), and the cloud shadows on the
// ground of each scene (see cloud-shadows.js).
export function drawWeatherInFront(skyColors, time) {
  const look = getWeatherLook();
  if (look.fog > 0) {
    drawFog(look.fog, skyColors);
  }
  if (look.rain > 0) {
    drawRain(look.rain, skyColors, time);
  }
  if (look.snow > 0) {
    drawSnow(look.snow, skyColors, time);
  }
  if (look.thunder) {
    drawLightningFlash(time);
  }
}

export function startWeather() {
  showWeatherWidget();
  setInterval(showWeatherWidget, 1000);
  // The real weather loads under a test weather too, so it is there when the visitor goes back to it.
  refreshWeather();
  setInterval(refreshWeather, WEATHER_REFRESH_MINUTES * 60 * 1000);
}
