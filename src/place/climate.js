// The climate of the shown place: which season each month of the year really is there.
// It comes from ERA5 (weather rebuilt from real measurements), 2010-2019: the mean temperature, the
// snow days and the rain of each month. First from the offline climate grid next to the page (see
// climate-grid.js). Where the grid has no file, the page asks Open-Meteo's free historical weather API
// once per place for the 10 years of daily data. It picks the seasons from them with
// pickSeasonOfEachMonth. Singapore is summer all year, Istanbul gets a short snowy winter, and Tromsø a
// long one. ERA5 was the closest to the station normals of 22 cities (see tools/climate/README.md).
// Until the climate is known, or without the network, the season follows the calendar (see season.js). Only the ice around the
// North Pole is known without an answer.

import { getPlaceAnswer, getPlaceKey } from "../core/place-cache.js";
import { readSavedJson, saveJson } from "../core/storage.js";
import { getTestValue } from "../core/test-values.js";
import { NO_FILE } from "./block-files.js";
import { getGridClimateAt } from "./climate-grid.js";
import { getGridLandAt } from "./land.js";
import {
  hasCoconutPalmsWith,
  hasCoolSummerWith,
  isHighLandWith,
  isHotDesertWith,
  isLeafyForestWith,
  isMediterraneanWith,
  isMildWinterWith,
  isOliveLandWith,
  isRainforestWith,
  isRiceLandWith,
  isSavannaWith,
  isSteppeWith,
  isTundraWith,
  getUsualClouds,
  isWeatherPossibleWith,
  pickSeasonOfEachMonth,
} from "./climate-rules.js";

// For testing: ?climate=tropical (summer all year, wet, like Singapore), ?climate=mild (no winter),
// ?climate=wet (a short, mild winter with a little snow) or ?climate=desert (hot and dry, like Cairo),
// with the month means of Singapore and Istanbul, for wet also the snow days and the rain of Istanbul,
// for tropical the rain of Singapore in mm, and for desert the month
// means and the rain of Cairo from the climate grid (see tests/climate.test.js). ?climate=wetdry has a wet and a dry
// season, like Bamako in the grid: green in August, dry from December to May. ?climate=drysummer is Izmir, with its dry
// summer, and ?climate=amazon is Manaus, with its rainforest.
const TEST_CLIMATES = {
  desert: {
    temperatures: [14.5, 16.4, 19.3, 22.6, 26.8, 29.3, 30.1, 30.6, 28.7, 25.3, 20.7, 16.2],
    snowDays: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rain: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4],
  },
  tropical: {
    temperatures: [26.0, 26.5, 27.1, 27.4, 28.0, 27.8, 27.4, 27.3, 27.3, 27.1, 26.7, 26.4],
    snowDays: null,
    rain: [240, 160, 185, 180, 170, 135, 150, 150, 140, 165, 255, 290],
  },
  wetdry: {
    temperatures: [24.2, 27.2, 30.3, 32.6, 32.4, 29.9, 27.3, 26.2, 26.8, 28.1, 26.9, 24.5],
    snowDays: null,
    rain: [0, 0, 0, 4, 32, 88, 196, 268, 164, 48, 0, 0],
  },
  // Izmir in the grid: green from November to May, gold from July to September.
  drysummer: {
    temperatures: [8.7, 10.8, 13.0, 16.8, 21.5, 26.1, 29.4, 29.6, 25.1, 19.1, 14.7, 9.8],
    snowDays: [0.7, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2],
    rain: [156, 112, 84, 68, 52, 36, 4, 4, 24, 76, 84, 104],
  },
  // Manaus in the grid: a rainforest with much more rain in March than in August.
  amazon: {
    temperatures: [26.4, 26.2, 26.4, 26.4, 26.5, 26.8, 26.9, 27.9, 28.4, 28.2, 27.6, 26.8],
    snowDays: null,
    rain: [288, 300, 388, 368, 276, 152, 80, 72, 108, 156, 192, 304],
  },
  // Ankara in the grid: snow in winter, a short green spring and a dry summer.
  steppe: {
    temperatures: [1.9, 4.6, 7.5, 12.3, 17.0, 21.2, 25.0, 25.1, 20.7, 13.7, 7.6, 3.1],
    snowDays: [5.6, 2.1, 1.3, 0.3, 0, 0, 0, 0, 0, 0, 0.2, 2.9],
    rain: [76, 48, 60, 36, 60, 44, 4, 12, 12, 36, 32, 60],
  },
  // Ulaanbaatar in the grid: a deep, dry winter, and a green summer with all the rain.
  coldsteppe: {
    temperatures: [-22.4, -18.4, -7.1, 2.7, 9.7, 16.2, 18.5, 15.9, 9.3, 0.4, -11.8, -19.7],
    snowDays: [1, 1.5, 2.4, 2.2, 2.7, 0.1, 0, 0, 1.2, 2.3, 3, 1.3],
    rain: [4, 4, 12, 16, 36, 52, 68, 64, 36, 16, 12, 4],
  },
  // Utqiagvik in the grid: the tundra by a sea that is ice for 8 months.
  polar: {
    temperatures: [-22, -21, -20, -14, -4, 3, 6, 5, 2, -3, -12, -21],
    snowDays: [3, 4, 3, 3, 3, 2, 1, 1, 4, 6, 6, 4],
    rain: [12, 16, 12, 8, 20, 24, 40, 40, 32, 28, 24, 16],
  },
  mild: {
    temperatures: [6.5, 6.7, 9.0, 11.7, 18.0, 22.0, 24.6, 25.2, 21.3, 16.9, 11.9, 7.5],
    snowDays: null,
    rain: null,
  },
  wet: {
    temperatures: [7.1, 7.8, 9.4, 12.8, 17.9, 22.6, 25.1, 25.5, 22.3, 17.1, 13.8, 9.2],
    snowDays: [5.3, 2.7, 0.8, 0, 0, 0, 0, 0, 0, 0, 0, 1.9],
    rain: [104, 69, 67, 42, 40, 35, 33, 18, 45, 88, 56, 106],
  },
};

// The sea is ice from this latitude to the North Pole, where the grid has no file. Until Open-Meteo answers, it has the climate of
// the pole itself, from the edge of the files of the grid that reach it. Without the snow days: most snow falls in
// September, right after the summer, and the rule that grows the winter from the snow finds none there.
const POLAR_ICE_LATITUDE = 80;
const POLAR_ICE_CLIMATE = makeClimate(
  [-24.2, -23.8, -23.9, -16.5, -7.4, 0.2, 0.8, -0.3, -5.7, -12.8, -19.5, -21.8],
  null,
  [16, 12, 12, 16, 16, 28, 28, 36, 36, 24, 16, 16],
);

// A day with at least this much snowfall, in cm, counts as a snow day: snow you can see fall.
const SNOW_DAY_FROM_CM = 0.2;
// The answer of Open-Meteo for each place, by its key: the climate of the place (see
// makeClimate), "asking" while the request runs, or { failedAt, failures } after a failed request. Kept
// for the whole visit, and in the browser (localStorage), so a place is asked only once.
const climateByPlace = {};
// The climate of each place from the offline grid, by its key, once it is known.
const gridClimateByPlace = {};
const SAVED_CLIMATE_KEY_START = "pixel-window climate ";
// The 10 years the climate comes from, and the data: ERA5.
const CLIMATE_YEARS = { start: "2010-01-01", end: "2019-12-31" };
const CLIMATE_MODEL = "era5";
// The page gives up on an answer after this many seconds: 10 years of days take the service a while.
const ANSWER_SECONDS = 40;

// The mean temperature of each month, from the daily means of the 10 years.
function getMonthMeans(times, temperatures) {
  const sums = new Array(12).fill(0);
  const counts = new Array(12).fill(0);
  times.forEach((day, index) => {
    if (temperatures[index] === null) {
      return;
    }
    // A day is like "2015-07-31": the month is the 2 digits after the year.
    const month = Number(day.slice(5, 7)) - 1;
    sums[month] += temperatures[index];
    counts[month] += 1;
  });
  return sums.map((sum, month) => sum / counts[month]);
}

// The mean rain of each month in mm over the 10 years (rain and snow as water), or null when the answer
// has no precipitation.
function getMonthRain(times, precipitations) {
  if (!Array.isArray(precipitations)) {
    return null;
  }
  const sums = new Array(12).fill(0);
  const years = new Set();
  times.forEach((day, index) => {
    years.add(day.slice(0, 4));
    if (precipitations[index] !== null) {
      sums[Number(day.slice(5, 7)) - 1] += precipitations[index];
    }
  });
  return sums.map((sum) => sum / years.size);
}

// The mean number of snow days of each month (see SNOW_DAY_FROM_CM) over the 10 years, or null when the
// answer has no snowfall.
function getMonthSnowDays(times, snowfalls) {
  if (!Array.isArray(snowfalls)) {
    return null;
  }
  const snowDays = new Array(12).fill(0);
  const years = new Set();
  times.forEach((day, index) => {
    years.add(day.slice(0, 4));
    if (snowfalls[index] !== null && snowfalls[index] >= SNOW_DAY_FROM_CM) {
      snowDays[Number(day.slice(5, 7)) - 1] += 1;
    }
  });
  return snowDays.map((count) => count / years.size);
}

// The climate of a place: the mean temperature, snow days and rain of each month (monthSnowDays and
// monthRain are null when not known), and the season of each month from them.
function makeClimate(monthTemperatures, monthSnowDays, monthRain) {
  const seasons = pickSeasonOfEachMonth(monthTemperatures, monthSnowDays);
  return { monthTemperatures, monthSnowDays, monthRain, seasons };
}

// True for a list of 12 numbers, one for each month.
function isMonthNumbers(value) {
  if (
    Array.isArray(value) &&
    value.length === 12 &&
    value.every((number) => Number.isFinite(number))
  ) {
    return true;
  }
  return false;
}

// The browser keeps the month means, snow days and rain. The snow days and the rain can be null, when
// the answer had no data for them (see makeClimate). An older save in another form is asked again.
function isSavedClimate(saved) {
  if (!isMonthNumbers(saved?.monthTemperatures)) {
    return false;
  }
  if (!isMonthNumbersOrNull(saved.monthSnowDays) || !isMonthNumbersOrNull(saved.monthRain)) {
    return false;
  }
  return true;
}

function isMonthNumbersOrNull(value) {
  if (value === null || isMonthNumbers(value)) {
    return true;
  }
  return false;
}

function readSavedClimate(key) {
  const saved = readSavedJson(SAVED_CLIMATE_KEY_START + key, isSavedClimate);
  if (saved === null) {
    return null;
  }
  return makeClimate(saved.monthTemperatures, saved.monthSnowDays, saved.monthRain);
}

function saveClimate(key, climate) {
  const saved = {
    monthTemperatures: climate.monthTemperatures,
    monthSnowDays: climate.monthSnowDays,
    monthRain: climate.monthRain,
  };
  saveJson(SAVED_CLIMATE_KEY_START + key, saved);
}

// Marks the request for the place as failed, so isTimeToAskAgain (core/retry-wait.js) waits longer
// after each failure. failures is how many failed before this one.
function rememberFailure(key, failures) {
  climateByPlace[key] = { failedAt: Date.now(), failures: failures + 1 };
}

async function askForClimate(key, latitude, longitude, failures) {
  climateByPlace[key] = "asking";
  // 2 decimals, not 1: at a tenth of a degree, the point for Tromsø lay on a 699 m mountain east of the
  // town, and gave it a much colder climate.
  const params = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    start_date: CLIMATE_YEARS.start,
    end_date: CLIMATE_YEARS.end,
    models: CLIMATE_MODEL,
    daily: "temperature_2m_mean,snowfall_sum,precipitation_sum",
  });
  try {
    const response = await fetch(
      "https://archive-api.open-meteo.com/v1/archive?" + params.toString(),
      { signal: AbortSignal.timeout(ANSWER_SECONDS * 1000) },
    );
    if (!response.ok) {
      rememberFailure(key, failures);
      return;
    }
    const answer = await response.json();
    const monthTemperatures = getMonthMeans(answer.daily.time, answer.daily.temperature_2m_mean);
    const monthSnowDays = getMonthSnowDays(answer.daily.time, answer.daily.snowfall_sum);
    const monthRain = getMonthRain(answer.daily.time, answer.daily.precipitation_sum);
    if (!isMonthNumbers(monthTemperatures)) {
      rememberFailure(key, failures);
      return;
    }
    const climate = makeClimate(monthTemperatures, monthSnowDays, monthRain);
    climateByPlace[key] = climate;
    saveClimate(key, climate);
  } catch {
    // No network, or a broken answer. The season follows the calendar, and the page asks again soon.
    rememberFailure(key, failures);
  }
}

// The climate of the place from the offline grid (see makeClimate), null while its file is not read,
// or NO_FILE where the grid has no file.
function getGridClimate(key, latitude, longitude) {
  if (gridClimateByPlace[key] !== undefined) {
    return gridClimateByPlace[key];
  }
  const values = getGridClimateAt(latitude, longitude);
  if (values === null || values === NO_FILE) {
    return values;
  }
  gridClimateByPlace[key] = makeClimate(
    values.monthTemperatures,
    values.monthSnowDays,
    values.monthRain,
  );
  return gridClimateByPlace[key];
}

// Returns the climate of the place (see makeClimate), or null while it is not known: the test climate,
// else the offline grid, else Open-Meteo, and until that answers the ice around the North Pole. The first call for a place starts the request, so the page
// asks again by itself when the place changes.
function getPlaceClimate(latitude, longitude) {
  const testClimate = getTestValue("climate");
  if (Object.hasOwn(TEST_CLIMATES, testClimate)) {
    const test = TEST_CLIMATES[testClimate];
    return makeClimate(test.temperatures, test.snowDays, test.rain);
  }
  const key = getPlaceKey(latitude, longitude);
  const gridClimate = getGridClimate(key, latitude, longitude);
  if (gridClimate !== NO_FILE) {
    return gridClimate;
  }
  const answer = getPlaceAnswer(
    climateByPlace,
    key,
    () => readSavedClimate(key),
    (failures) => askForClimate(key, latitude, longitude, failures),
  );
  return answer === null && latitude >= POLAR_ICE_LATITUDE ? POLAR_ICE_CLIMATE : answer;
}

// True when the climate of the place is read from the files of the page: the test climate, or the
// offline grid, also where the grid has no file. There the climate comes from Open-Meteo, a live
// service that can take seconds, so this does not wait for it.
export function isClimateFileRead(latitude, longitude) {
  if (Object.hasOwn(TEST_CLIMATES, getTestValue("climate"))) {
    return true;
  }
  if (getGridClimate(getPlaceKey(latitude, longitude), latitude, longitude) === null) {
    return false;
  }
  return true;
}

// True when the climate of the place passes the rule: a function of its month temperatures and month
// rain, and the place. False while the climate is not known.
function passesRuleAt(latitude, longitude, rule) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return false;
  }
  return rule(climate.monthTemperatures, climate.monthRain, { latitude, longitude });
}

// Returns the season of each month at the place, or null while it is not known.
export function getPlaceSeasons(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return null;
  }
  return climate.seasons;
}

// Returns the mean temperature of each month at the place in degrees C, or null while it is not known.
export function getMonthTemperaturesAt(latitude, longitude) {
  return getPlaceClimate(latitude, longitude)?.monthTemperatures ?? null;
}

// Returns the rain of each month at the place in mm, or null while it is not known.
export function getMonthRainAt(latitude, longitude) {
  return getPlaceClimate(latitude, longitude)?.monthRain ?? null;
}

// How much of the sky clouds cover on a usual day of the month (from 0), or null while the climate is not known.
export function getUsualCloudsAt(latitude, longitude, month) {
  const temperatures = getMonthTemperaturesAt(latitude, longitude);
  const monthRain = getMonthRainAt(latitude, longitude);
  if (temperatures === null || monthRain === null) {
    return null;
  }
  return getUsualClouds(temperatures[month], monthRain[month]);
}

// True when the weather kind can happen at the place in the month (from 0), or while its climate is not known.
export function isWeatherPossibleAt(latitude, longitude, kind, month) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return true;
  }
  return isWeatherPossibleWith(climate.monthTemperatures, kind, climate.monthSnowDays, month);
}

// True when the winter at the place is mild. False while its climate is not known: then the
// page shows a cold winter.
export function hasMildWinterAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isMildWinterWith);
}

// True when a rainforest grows at the place. False while its climate is not known.
export function hasRainforestAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isRainforestWith);
}

// True where coconut palms grow by the sea. False while the climate of the place is not known.
export function hasCoconutPalmsAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, hasCoconutPalmsWith);
}

// True when the place is a hot desert. False while its climate is not known.
export function hasHotDesertAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isHotDesertWith);
}

// True when the place has a Mediterranean summer. False while its climate is not known.
export function hasMediterraneanAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isMediterraneanWith);
}

// True when olive trees grow on the dry hills at the place. False while its climate is not known.
export function hasOliveLandAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isOliveLandWith);
}

// True when old leafy forests grow at the place. False while its climate is not known.
export function hasLeafyForestAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isLeafyForestWith);
}

// True when the summer of the place is cool. False while its climate is not known.
export function hasCoolSummerAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, hasCoolSummerWith);
}

// True when the place lies in the African savanna. False while its climate is not known.
export function hasSavannaAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isSavannaWith);
}

// True when the place lies in the steppe. False while its climate is not known.
export function hasSteppeAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isSteppeWith);
}

// True when the place lies in the high dry land. False while its climate or its height is not known.
export function hasHighLandAt(latitude, longitude) {
  const heightM = getGridLandAt(latitude, longitude)?.heightM;
  if (heightM === undefined) {
    return false;
  }
  return passesRuleAt(latitude, longitude, (temperatures, rain, spot) =>
    isHighLandWith(temperatures, rain, { ...spot, heightM }),
  );
}

// True when the place lies in the tundra or in the ice near a pole. False while its climate is not known.
export function hasTundraAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isTundraWith);
}

// True when rice grows on flooded fields at the place, all year warm. False while its climate is not known.
export function hasRiceLandAt(latitude, longitude) {
  return passesRuleAt(latitude, longitude, isRiceLandWith);
}
