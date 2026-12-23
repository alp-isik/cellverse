// The weather: the real weather at the page's place (place in place/place.js), from the free Open-Meteo API
// (no key). It asks again every WEATHER_REFRESH_MINUTES. The weather is separate from the season,
// so a winter day can be clear and a summer day can be rainy.
// For testing, ?weather=rain in the address (or the Weather row in the menu) picks a weather. A number is a code of the weather
// service, like ?weather=51 for light drizzle.
// Without the network, the sky is the usual one of the month, and calm (getUsualLook). The weather in words is in ui/weather-line.js,
// the weather in the picture in painted/painted-state.js.

import { isObject } from "../../core/checks.js";
import { getTestValue } from "../../core/test-values.js";
import { getPageTime, setShownTimeZone, toShownTime } from "../../core/time.js";
import { getUsualCloudsAt, isWeatherPossibleAt } from "../../place/climate.js";
import { findMissingPlaceName, place } from "../../place/place.js";
import { getPlaceKey } from "../../core/place-cache.js";
import { getRetryWaitSeconds } from "../../core/retry-wait.js";
import { showWeatherLine } from "../../ui/weather-line.js";
import { getWeatherAddress } from "./weather-address.js";
import { getSunDate } from "../sky/sun.js";

const WEATHER_REFRESH_MINUTES = 15;
// The age of the weather is looked at this often: the timers of a computer stand still while it sleeps, and its clock does not.
const AGE_CHECK_SECONDS = 60;
// The page gives up on an answer after this many seconds.
const ANSWER_SECONDS = 20;
// When the weather was asked for last, and if that failed.
let askedAtMs = 0;
let hasLastTryFailed = false;
// After a failed request, the weather is asked again before the next refresh (see core/retry-wait.js).
// The waiting retry, or null. Only one retry waits at a time.
let retryTimer = null;
let failuresInRow = 0;

function retrySoon() {
  hasLastTryFailed = true;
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

// How each kind of weather looks. cloudCover goes from 0 (clear) to 1 (overcast). rain, snow, hail and
// fog go from 0 (none) to 1 (heavy). thunder is true in a storm. wind is the wind speed in km/h
// for the test weather (see wind.js). The real weather uses the real wind.
export const WEATHER_LOOKS = {
  clear: { cloudCover: 0, rain: 0, snow: 0, hail: 0, fog: 0, thunder: false, wind: 5 },
  cloudy: { cloudCover: 0.5, rain: 0, snow: 0, hail: 0, fog: 0, thunder: false, wind: 10 },
  overcast: { cloudCover: 1, rain: 0, snow: 0, hail: 0, fog: 0, thunder: false, wind: 10 },
  fog: { cloudCover: 0.7, rain: 0, snow: 0, hail: 0, fog: 1, thunder: false, wind: 3 },
  rain: { cloudCover: 1, rain: 0.6, snow: 0, hail: 0, fog: 0, thunder: false, wind: 20 },
  snow: { cloudCover: 0.9, rain: 0, snow: 0.7, hail: 0, fog: 0, thunder: false, wind: 15 },
  storm: { cloudCover: 1, rain: 1, snow: 0, hail: 0, fog: 0, thunder: true, wind: 45 },
  hail: { cloudCover: 1, rain: 0.6, snow: 0, hail: 1, fog: 0, thunder: true, wind: 40 },
};

// How much of it falls, and how covered the sky is, for the codes that differ from their kind above. highClouds: thin clouds
// of ice high up. The codes: the WMO table in https://open-meteo.com/en/docs.
const CODE_AMOUNTS = {
  // Mainly clear.
  1: { cloudCover: 0.22, highClouds: 0.35 },
  2: { cloudCover: 0.5, highClouds: 0.2 },
  // Drizzle, from light to dense. 56 and 57 freeze.
  51: { rain: 0.12, wind: 8 },
  53: { rain: 0.18, wind: 8 },
  55: { rain: 0.24, wind: 10 },
  56: { rain: 0.12, wind: 8 },
  57: { rain: 0.24, wind: 10 },
  // Rain: slight, normal and heavy. 66 and 67 freeze.
  61: { rain: 0.36, wind: 12 },
  63: { rain: 0.6 },
  65: { rain: 0.9 },
  66: { rain: 0.36, wind: 12 },
  67: { rain: 0.9 },
  71: { snow: 0.3, wind: 8 },
  73: { snow: 0.6 },
  75: { snow: 1, wind: 24 },
  77: { snow: 0.25, wind: 8 },
  // Showers: the last one is a cloudburst.
  80: { rain: 0.4 },
  81: { rain: 0.65 },
  82: { rain: 1, wind: 30 },
  85: { snow: 0.4 },
  86: { snow: 0.9, wind: 24 },
  96: { rain: 0.5, hail: 0.45 },
  99: { rain: 0.8, hail: 1 },
};

// The weather now. temperature is in degrees C, and null until the first answer comes. windSpeed is in km/h, windFrom is the
// direction that the wind comes from, in degrees (270 is the west), and null while it is not known. code: the code of
// the service. clouds: { low, middle, high }, how much of the sky each layer of clouds covers, in percent, or null.
// snowDepth: how deep the snow lies on the ground, in m, or null while it is not known. tomorrow: the kind of weather of the next
// day, or null while it is not known.
const NO_WEATHER = {
  kind: "clear",
  code: null,
  temperature: null,
  windSpeed: 0,
  windFrom: null,
  clouds: null,
  snowDepth: null,
  tomorrow: null,
};
export const weather = { ...NO_WEATHER };

// Turns a weather code from Open-Meteo (the WMO codes) into one of the kinds in WEATHER_LOOKS.
export function getWeatherKind(code) {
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
  // A thunderstorm with slight (96) or heavy (99) hail.
  if (code === 96 || code === 99) {
    return "hail";
  }
  if (code >= 95) {
    return "storm";
  }
  // Drizzle (51 to 57), rain (61 to 67) and rain showers (80 to 82).
  return "rain";
}

// The month at the shown place, from 0. With a picked season, the middle one of it.
function getShownMonth() {
  return toShownTime(getSunDate(getPageTime())).getMonth();
}

// True when the weather kind can happen at the shown place in the shown month, or while its climate is not known
// (see climate.js). No snow in Singapore, and none in Oslo in July. The real weather always shows.
export function isWeatherPossible(kind) {
  return isWeatherPossibleAt(place.latitude, place.longitude, kind, getShownMonth());
}

const LAST_CODE = 99;

// The code from ?weather=51 in the address, or null when there is none.
function getTestCode() {
  const text = getTestValue("weather");
  return /^\d{1,2}$/.test(text ?? "") && Number(text) <= LAST_CODE ? Number(text) : null;
}

// The weather kind from ?weather= in the address, or null when there is none, or when it never
// happens at the place.
export function getTestWeatherKind() {
  const testCode = getTestCode();
  const testKind = testCode === null ? getTestValue("weather") : getWeatherKind(testCode);
  if (Object.hasOwn(WEATHER_LOOKS, testKind) && isWeatherPossible(testKind)) {
    return testKind;
  }
  return null;
}

// The kind of weather to show: the test weather, or the real one.
export function getShownWeatherKind() {
  const testKind = getTestWeatherKind();
  if (testKind !== null) {
    return testKind;
  }
  return weather.kind;
}

// The kind of weather of the next day: the test weather, or the one that the service expects, or null while it is not known.
export function getTomorrowKind() {
  return getTestWeatherKind() ?? weather.tomorrow;
}

// How the shown weather looks: its kind, how much of it there is, and the clouds of the service.
export function getWeatherLook() {
  const testKind = getTestWeatherKind();
  if (testKind !== null) {
    const amounts = CODE_AMOUNTS[getTestCode()] ?? {};
    const look = { highClouds: 0, ...WEATHER_LOOKS[testKind], ...amounts };
    // ?clouds=80 is a sky that low clouds cover for 80%.
    const testClouds = Number.parseFloat(getTestValue("clouds"));
    return testClouds >= 0 ? { ...look, cloudCover: Math.min(1, testClouds / 100) } : look;
  }
  const isUnknown = weather.kind === NO_WEATHER.kind && weather.temperature === null;
  if (isUnknown) {
    return getUsualLook();
  }
  const {
    cloudCover,
    highClouds = 0,
    ...look
  } = {
    ...WEATHER_LOOKS[weather.kind],
    ...CODE_AMOUNTS[weather.code],
  };
  return { ...look, ...getCloudAmounts(weather, cloudCover, highClouds) };
}

// While the climate of the place is not known: a few clouds.
const FEW_CLOUDS = 0.25;

// The look while the real weather is not known: the usual clouds of the month, dry and calm. The title says no weather then.
function getUsualLook() {
  const clouds = getUsualCloudsAt(place.latitude, place.longitude, getShownMonth()) ?? FEW_CLOUDS;
  return { ...WEATHER_LOOKS.clear, cloudCover: clouds, highClouds: clouds / 2 };
}

// The codes of a dry sky, and how covered each one can be: the word in the title and the picture say the same.
const DRY_COVERS = { 0: [0, 0], 1: [0.12, 0.35], 2: [0.36, 0.7], 3: [0.8, 1] };
// Clouds in the middle of the air close a sky less than low ones.
const MIDDLE_SHARE = 0.8;

// The clouds in the layers that the service measured, inside the limits of the code. Without them, the clouds of the code.
function getCloudAmounts({ code, clouds }, cloudCover, highClouds) {
  if (clouds === null) {
    return { cloudCover, highClouds };
  }
  const [least, most] = DRY_COVERS[code] ?? [cloudCover, cloudCover];
  const low = Math.max(clouds.low, clouds.middle * MIDDLE_SHARE) / 100;
  return {
    cloudCover: Math.min(most, Math.max(least, low)),
    highClouds: clouds.high / 100,
  };
}

// The key of the place the weather in `weather` is for (see getPlaceKey), or null while there is none.
let weatherPlaceKey = null;

// The place that the last answer or the last failure was for.
let answeredPlaceKey = null;

// False while the first answer for the shown place is on its way: the weather is only a guess until then.
export function isWeatherKnown() {
  return (
    getTestWeatherKind() !== null ||
    answeredPlaceKey === getPlaceKey(place.latitude, place.longitude)
  );
}

// No real weather: clear, and no words for it until the next answer comes.
function clearWeather() {
  Object.assign(weather, NO_WEATHER);
  weatherPlaceKey = null;
  showWeatherLine();
}

// Asks Open-Meteo for the weather now. If the network or the API fails, the last weather stays, and it
// asks again in a minute. On a new place, the weather of the old place goes at once, so it does not
// show there while the answer is on its way, or when it fails.
export async function refreshWeather() {
  askedAtMs = Date.now();
  hasLastTryFailed = false;
  // The name of the own place can be missing after a failure. Each refresh asks again (see place.js).
  findMissingPlaceName();
  const placeKey = getPlaceKey(place.latitude, place.longitude);
  if (placeKey !== weatherPlaceKey) {
    clearWeather();
  }
  try {
    const response = await fetch(getWeatherAddress(place), {
      signal: AbortSignal.timeout(ANSWER_SECONDS * 1000),
    });
    if (!response.ok) {
      retrySoon();
      return;
    }
    const answer = await response.json();
    // The page moved to another place while the answer was on its way, so it is for the old place.
    if (getPlaceKey(place.latitude, place.longitude) !== placeKey) {
      return;
    }
    // Open-Meteo can answer with null for a value it has no data for. Then the last weather stays.
    if (!isUsableWeatherAnswer(answer)) {
      retrySoon();
      return;
    }
    readWeather(answer);
    if (place.city?.hasGuessedZone && typeof answer.timezone === "string") {
      setShownTimeZone(answer.timezone);
    }
    weatherPlaceKey = placeKey;
    failuresInRow = 0;
    showWeatherLine();
  } catch {
    // No network, or a broken answer. The last weather stays, and the clock asks again soon.
    retrySoon();
  } finally {
    // A late answer for the old place says nothing about the new one.
    if (getPlaceKey(place.latitude, place.longitude) === placeKey) {
      answeredPlaceKey = placeKey;
    }
  }
}

// Takes the weather from the answer. The wind direction, the layers of clouds, the snow and the next day can be missing.
function readWeather({ current, daily }) {
  const [low, middle, high] = [
    current.cloud_cover_low,
    current.cloud_cover_mid,
    current.cloud_cover_high,
  ];
  const tomorrowCode = daily?.weather_code?.[1];
  Object.assign(weather, {
    kind: getWeatherKind(current.weather_code),
    code: current.weather_code,
    temperature: current.temperature_2m,
    windSpeed: current.wind_speed_10m,
    windFrom: Number.isFinite(current.wind_direction_10m) ? current.wind_direction_10m : null,
    clouds: [low, middle, high].every(Number.isFinite) ? { low, middle, high } : null,
    snowDepth: Number.isFinite(current.snow_depth) ? current.snow_depth : null,
    tomorrow: Number.isFinite(tomorrowCode) ? getWeatherKind(tomorrowCode) : null,
  });
}

// True when the answer has the 3 values the page shows, each a number.
function isUsableWeatherAnswer(answer) {
  if (!isObject(answer) || !isObject(answer.current)) {
    return false;
  }
  const { temperature_2m, weather_code, wind_speed_10m } = answer.current;
  if (
    !Number.isFinite(temperature_2m) ||
    !Number.isFinite(weather_code) ||
    !Number.isFinite(wind_speed_10m)
  ) {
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
  if (
    Number.isNaN(temperature) ||
    temperature < LOWEST_TEST_TEMPERATURE ||
    temperature > HIGHEST_TEST_TEMPERATURE
  ) {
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

function refreshOldWeather() {
  const ageMs = Date.now() - askedAtMs;
  // Below 0, the clock of the computer was set back since then.
  if (ageMs < 0 || ageMs >= WEATHER_REFRESH_MINUTES * 60 * 1000) {
    refreshWeather();
  }
}

export function startWeather() {
  showWeatherLine();
  setInterval(showWeatherLine, 1000);
  // The real weather loads under a test weather too, so it is there when the visitor goes back to it.
  refreshWeather();
  setInterval(refreshOldWeather, AGE_CHECK_SECONDS * 1000);
  // The page shows again, for example after a sleep: the check above would come some seconds late.
  document.addEventListener("visibilitychange", refreshOldWeather);
  // After a sleep the page is often awake before its network.
  window.addEventListener("online", () => {
    if (hasLastTryFailed) {
      refreshWeather();
    }
  });
}
