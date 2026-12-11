// The climate of the shown place: which season each month of the year really is there.
// It comes from ERA5 (weather rebuilt from real measurements), 2010-2019: the mean temperature, the
// snow days and the rain of each month. First from the offline climate grid next to the page (see
// climate-grid.js). Where the grid has no file, the page asks Open-Meteo's free historical weather API
// once per place for the 10 years of daily data. It picks the seasons from them with
// pickSeasonOfEachMonth. Singapore is summer all year, Istanbul gets a short snowy winter, and Tromsø a
// long one. ERA5 was the closest to the station normals of 22 cities (see docs/climate-study.md).
// Until the climate is known, or without the network, the season follows the calendar (see season.js).

import { getTestValue } from "../core/test-values.js";
import { NO_TILE, getGridClimateAt } from "./climate-grid.js";
import { getPlaceAnswer } from "../core/place-cache.js";
import { readSavedJson, saveJson } from "../core/storage.js";

// For testing: ?climate=tropical (summer all year, wet, like Singapore), ?climate=mild (no winter),
// ?climate=wet (a short, mild winter with a little snow) or ?climate=desert (hot and dry, like Cairo),
// with the month means of Singapore and Istanbul, for wet also the snow days and the rain of Istanbul
// (so its beach gets stone pines), for tropical the rain of Singapore in mm, and for desert the month
// means and the rain of Cairo from the climate grid (see tests/climate.test.js).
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

// A month this warm or warmer is summer, in degrees C (mean of the whole month).
const SUMMER_FROM = 20;
// A month below this is winter.
const FROST_BELOW = 0;
// Without snow data (a test climate), the snowy winter shows only where the coldest month is below this.
const SNOW_WINTER_BELOW = 3;
// A day with at least this much snowfall, in cm, counts as a snow day: snow you can see fall.
const SNOW_DAY_FROM_CM = 0.2;
// A month with this many snow days or more, on average, is winter: where snow falls, it is winter
// (Alp, 2026-11-25). Then Istanbul and London get December to February, and Vancouver February.
const SNOW_DAYS_FOR_WINTER = 1;
// Snow falls at a place now and then when it gets this many snow days a year on average: once in the
// 10 years.
const SNOW_POSSIBLE_DAYS_PER_YEAR = 0.1;
// The fewest months of summer and of winter: the 3 warmest or coldest months in a row.
const SEASON_CORE_MONTHS = 3;
// Without snow data, snow can fall now and then only where the coldest month is below this. Rome (8 °C)
// and Istanbul (6 °C) get snow some years. Lisbon, Sydney and Cairo (11-14 °C) almost never do.
const SNOW_POSSIBLE_BELOW = 10;
// A winter is mild when its coldest month is warmer than this: the snow melts again, and the lakes do
// not freeze. London, Istanbul and Vancouver get the mild winter scene, Oslo the frozen lake.
const MILD_WINTER_ABOVE = 0;
// Hail comes from a thunderstorm in a warm month, so a place gets hail only when its warmest month
// is this warm or warmer. Oslo (17.5 °C) and Sydney get it. Tromsø (13 °C) and Svalbard do not.
const HAIL_WARMEST_FROM = 15;
// A rainforest grows where every month is warm and wet (Köppen's tropical rainforest and monsoon
// climates): the coldest month at this temperature or warmer, in degrees C, and the driest month with
// RAINFOREST_DRIEST_MM of rain or more. A monsoon place has a short dry season, but so much rain in the
// year that the forest stays: its driest month has at least 100 mm less a 25th of the year's rain.
const RAINFOREST_COLDEST_FROM = 18;
const RAINFOREST_DRIEST_MM = 60;
// Palms grow by the sea where the coldest month is this warm or warmer, in degrees C: Nice (9 °C),
// Barcelona, Lisbon and Sydney have them. Istanbul (6 °C) and London (5 °C) are too cold.
const PALMS_COLDEST_FROM = 8;
// In Köppen's climates, a summer is hot when its warmest month is this warm or warmer, in degrees C.
// Stone pines grow on a coast with a hot, dry summer that is too cold for palms, like Istanbul (Köppen's
// Csa: a hot summer and a dry summer, see hasDrySummer).
const HOT_SUMMER_FROM = 22;
// In Köppen's climates, a summer is dry when its driest month has less rain than this, in mm, and less
// than a third of the wettest winter month.
const DRY_SUMMER_BELOW_MM = 40;
// Köppen's dry climates: a place is dry when its year's rain in mm is less than DRY_MM_PER_DEGREE times
// its mean temperature in degrees C, plus DRY_MM_WARM_RAIN when WARM_HALF_RAIN_SHARE of the rain or
// more falls in the warm half of the year, plus DRY_MM_SPREAD_RAIN when the rain falls in both halves.
// A desert gets less than half of that, a steppe more. A desert is hot when its mean temperature is
// HOT_DESERT_FROM or more (Köppen's BWh): Cairo, Riyadh, Dubai and Phoenix.
const DRY_MM_PER_DEGREE = 20;
const DRY_MM_WARM_RAIN = 280;
const DRY_MM_SPREAD_RAIN = 140;
const WARM_HALF_RAIN_SHARE = 0.7;
const HOT_DESERT_FROM = 18;
// The months of each half of the year.
const HALF_YEAR_MONTHS = 6;

// The month after or before month, around the year: after 11 (December) comes 0 (January). Like
// wrap in drawing/math.js, which climate.js does not import: it loads no drawing code.
function getMonthAfter(month, steps) {
  return (((month + steps) % 12) + 12) % 12;
}

// The first month of the monthCount months in a row with the highest sum (sign 1), or the lowest
// (sign -1).
function findCoreStart(monthTemperatures, sign, monthCount = SEASON_CORE_MONTHS) {
  let bestStart = 0;
  let bestSum = -Infinity;
  for (let start = 0; start < 12; start++) {
    let sum = 0;
    for (let step = 0; step < monthCount; step++) {
      sum += sign * monthTemperatures[getMonthAfter(start, step)];
    }
    if (sum > bestSum) {
      bestSum = sum;
      bestStart = start;
    }
  }
  return bestStart;
}

// Marks the core months as season, then grows the season to the months next to it that still pass
// isPartOfSeason. It never takes the last 2 free months, so spring and autumn get one each.
function markSeason(seasons, monthTemperatures, coreStart, season, isPartOfSeason) {
  let first = coreStart;
  let last = getMonthAfter(coreStart, SEASON_CORE_MONTHS - 1);
  for (let step = 0; step < SEASON_CORE_MONTHS; step++) {
    seasons[getMonthAfter(coreStart, step)] = season;
  }

  let isGrowing = true;
  while (isGrowing) {
    isGrowing = false;
    const freeMonths = seasons.filter((name) => name === null).length;
    const after = getMonthAfter(last, 1);
    const before = getMonthAfter(first, -1);
    if (freeMonths > 2 && seasons[after] === null && isPartOfSeason(monthTemperatures[after])) {
      seasons[after] = season;
      last = after;
      isGrowing = true;
    } else if (
      freeMonths > 2 &&
      seasons[before] === null &&
      isPartOfSeason(monthTemperatures[before])
    ) {
      seasons[before] = season;
      first = before;
      isGrowing = true;
    }
  }
}

// Fills the free months after summer with autumn and the ones before summer with spring.
// With a winter, autumn runs up to the winter. Without one, autumn runs up to and with the coldest
// month, while it cools down, and spring comes after it, while it warms up. Both get one month at least.
function fillSpringAndAutumn(seasons, monthTemperatures) {
  const summerEnd = seasons.findIndex(
    (name, month) => name === "summer" && seasons[getMonthAfter(month, 1)] !== "summer",
  );
  // The free months in order, from the first one after summer.
  const freeMonths = [];
  let freeMonthsBeforeWinter = null;
  for (let step = 1; step < 12; step++) {
    const month = getMonthAfter(summerEnd, step);
    if (seasons[month] === "winter" && freeMonthsBeforeWinter === null) {
      freeMonthsBeforeWinter = freeMonths.length;
    }
    if (seasons[month] === null) {
      freeMonths.push(month);
    }
  }

  let autumnMonths = freeMonthsBeforeWinter;
  if (autumnMonths === null) {
    let coldestPlace = 0;
    freeMonths.forEach((month, place) => {
      if (monthTemperatures[month] < monthTemperatures[freeMonths[coldestPlace]]) {
        coldestPlace = place;
      }
    });
    autumnMonths = Math.min(coldestPlace + 1, freeMonths.length - 1);
  }
  freeMonths.forEach((month, place) => {
    seasons[month] = place < autumnMonths ? "autumn" : "spring";
  });
}

// Marks the winter from the snow: the snowiest month, and the months next to it while they are snowy or
// freeze. It starts from the snowiest month, not the coldest, because in a mild place like Vancouver the
// coldest month (December) is not the snowy one (February). The months between those two are cold too,
// so they are winter as well. Where no month is snowy enough, it starts from the coldest month, for a
// place that freezes with little snow. A winter month never touches summer, so spring and autumn keep
// one month each.
function markSnowWinter(seasons, monthTemperatures, monthSnowDays) {
  const coldestMonth = monthTemperatures.indexOf(Math.min(...monthTemperatures));
  const snowiestMonth = monthSnowDays.indexOf(Math.max(...monthSnowDays));
  // The months from the snowiest month to the coldest one, the short way around the year. Only where
  // the snowiest month is snowy enough.
  const monthsToColdest = new Set();
  let startMonth = coldestMonth;
  if (monthSnowDays[snowiestMonth] >= SNOW_DAYS_FOR_WINTER) {
    startMonth = snowiestMonth;
    monthsToColdest.add(snowiestMonth);
    const direction = (coldestMonth - snowiestMonth + 12) % 12 <= 6 ? 1 : -1;
    for (
      let month = snowiestMonth;
      month !== coldestMonth;
      month = getMonthAfter(month, direction)
    ) {
      monthsToColdest.add(getMonthAfter(month, direction));
    }
  }
  const isWinterMonth = (month) => {
    const isSnowy = monthSnowDays[month] >= SNOW_DAYS_FOR_WINTER;
    if (isSnowy || monthTemperatures[month] < FROST_BELOW || monthsToColdest.has(month)) {
      return true;
    }
    return false;
  };
  const isRoomForWinter = (month) => {
    const isNextToSummer =
      seasons[getMonthAfter(month, 1)] === "summer" ||
      seasons[getMonthAfter(month, -1)] === "summer";
    if (seasons[month] === null && !isNextToSummer) {
      return true;
    }
    return false;
  };
  if (!isWinterMonth(startMonth) || !isRoomForWinter(startMonth)) {
    return;
  }
  seasons[startMonth] = "winter";
  let first = startMonth;
  let last = startMonth;
  let isGrowing = true;
  while (isGrowing) {
    isGrowing = false;
    const after = getMonthAfter(last, 1);
    const before = getMonthAfter(first, -1);
    if (isWinterMonth(after) && isRoomForWinter(after)) {
      seasons[after] = "winter";
      last = after;
      isGrowing = true;
    }
    if (isWinterMonth(before) && isRoomForWinter(before)) {
      seasons[before] = "winter";
      first = before;
      isGrowing = true;
    }
  }
}

// Returns the season of each month, from 0 (January) to 11 (December), for the mean temperature of each
// month in degrees C and the mean snow days of each month (see SNOW_DAY_FROM_CM). Where snow falls on
// SNOW_DAYS_FOR_WINTER days of a month or more, that month is winter. Without snow days (null, a test
// climate), only a cold winter counts: the coldest month must be below SNOW_WINTER_BELOW. It also works
// south of the equator, because it follows the temperature.
export function pickSeasonOfEachMonth(monthTemperatures, monthSnowDays = null) {
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (warmest < FROST_BELOW) {
    return new Array(12).fill("winter");
  }
  if (coldest >= SUMMER_FROM) {
    return new Array(12).fill("summer");
  }

  const seasons = new Array(12).fill(null);
  markSeason(
    seasons,
    monthTemperatures,
    findCoreStart(monthTemperatures, 1),
    "summer",
    (temperature) => temperature >= SUMMER_FROM,
  );
  if (monthSnowDays !== null) {
    markSnowWinter(seasons, monthTemperatures, monthSnowDays);
  } else {
    // Winter needs room for its 3 months and one month of spring and autumn around it.
    const freeMonths = seasons.filter((name) => name === null).length;
    if (coldest < SNOW_WINTER_BELOW && freeMonths >= SEASON_CORE_MONTHS + 2) {
      markSeason(
        seasons,
        monthTemperatures,
        findCoreStart(monthTemperatures, -1),
        "winter",
        (temperature) => temperature < FROST_BELOW,
      );
    }
  }
  fillSpringAndAutumn(seasons, monthTemperatures);
  return seasons;
}

// The middle month of a season in seasons (the season of each month), or null when the season is not
// there or lasts all year. A season can run over the new year, like a winter from November to March.
export function getMiddleMonthOf(seasons, season) {
  const firstMonth = seasons.findIndex(
    (name, month) => name === season && seasons[getMonthAfter(month, -1)] !== season,
  );
  if (firstMonth === -1) {
    return null;
  }
  let length = 0;
  while (length < 12 && seasons[getMonthAfter(firstMonth, length)] === season) {
    length += 1;
  }
  return getMonthAfter(firstMonth, Math.floor(length / 2));
}

// The answer of Open-Meteo for each place, by its key (see getPlaceKey): the climate of the place (see
// makeClimate), "asking" while the request runs, or { failedAt, failures } after a failed request. Kept
// for the whole visit, and in the browser (localStorage), so a place is asked only once.
const climateByPlace = {};
// The climate of each place from the offline grid, by its key, once it is known.
const gridClimateByPlace = {};
const SAVED_CLIMATE_KEY_START = "pixel-window climate ";
// The 10 years the climate comes from, and the data: ERA5.
const CLIMATE_YEARS = { start: "2010-01-01", end: "2019-12-31" };
const CLIMATE_MODEL = "era5";

// The place is rounded to 2 decimals, about 1 km, like the weather request. At a tenth of a degree, the
// point for Tromsø lay on a 699 m mountain east of the town, and gave it a much colder climate.
function getPlaceKey(latitude, longitude) {
  return latitude.toFixed(2) + "," + longitude.toFixed(2);
}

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
// or NO_TILE where the grid has no file.
function getGridClimate(key, latitude, longitude) {
  if (gridClimateByPlace[key] !== undefined) {
    return gridClimateByPlace[key];
  }
  const values = getGridClimateAt(latitude, longitude);
  if (values === null || values === NO_TILE) {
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
// else the offline grid, else Open-Meteo. The first call for a place starts the request, so the page
// asks again by itself when the place changes.
function getPlaceClimate(latitude, longitude) {
  const testClimate = getTestValue("climate");
  if (Object.hasOwn(TEST_CLIMATES, testClimate)) {
    const test = TEST_CLIMATES[testClimate];
    return makeClimate(test.temperatures, test.snowDays, test.rain);
  }
  const key = getPlaceKey(latitude, longitude);
  const gridClimate = getGridClimate(key, latitude, longitude);
  if (gridClimate !== NO_TILE) {
    return gridClimate;
  }
  return getPlaceAnswer(
    climateByPlace,
    key,
    () => readSavedClimate(key),
    (failures) => askForClimate(key, latitude, longitude, failures),
  );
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

// Returns the season of each month at the place, or null while it is not known.
export function getPlaceSeasons(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return null;
  }
  return climate.seasons;
}

// True when the weather kind (see WEATHER_LOOKS in weather.js) can happen with these month means and
// snow days. Snow needs snow days now and then, or without snow data (null) a cool winter. Rain and
// storms need a month that thaws, so a place that never thaws, like inner Antarctica, gets only snow.
// Hail needs a warm month (HAIL_WARMEST_FROM).
// Clear, cloudy, overcast and fog happen everywhere.
export function isWeatherPossibleWith(monthTemperatures, kind, monthSnowDays = null) {
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (kind === "snow" && monthSnowDays !== null) {
    const snowDaysPerYear = monthSnowDays.reduce((sum, days) => sum + days, 0);
    if (snowDaysPerYear >= SNOW_POSSIBLE_DAYS_PER_YEAR) {
      return true;
    }
    return false;
  }
  if (kind === "snow") {
    if (coldest < SNOW_POSSIBLE_BELOW) {
      return true;
    }
    return false;
  }
  if (kind === "hail") {
    if (warmest >= HAIL_WARMEST_FROM) {
      return true;
    }
    return false;
  }
  if (kind === "rain" || kind === "storm") {
    if (warmest >= FROST_BELOW) {
      return true;
    }
    return false;
  }
  return true;
}

// True when the weather kind can happen at the place, or while its climate is not known.
export function isWeatherPossibleAt(latitude, longitude, kind) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return true;
  }
  return isWeatherPossibleWith(climate.monthTemperatures, kind, climate.monthSnowDays);
}

// True when a winter with these month means is mild (see MILD_WINTER_ABOVE).
export function isMildWinterWith(monthTemperatures) {
  if (Math.min(...monthTemperatures) > MILD_WINTER_ABOVE) {
    return true;
  }
  return false;
}

// True when the winter at the place is mild. False while its climate is not known, so the page shows
// the frozen lake until the answer comes.
export function hasMildWinterAt(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return false;
  }
  return isMildWinterWith(climate.monthTemperatures);
}

// True when a rainforest grows with these month means and month rain in mm (see RAINFOREST_COLDEST_FROM).
// False when the rain is not known (null).
export function isRainforestWith(monthTemperatures, monthRain) {
  if (monthRain === null || Math.min(...monthTemperatures) < RAINFOREST_COLDEST_FROM) {
    return false;
  }
  const driest = Math.min(...monthRain);
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  if (driest >= RAINFOREST_DRIEST_MM || driest >= 100 - yearRain / 25) {
    return true;
  }
  return false;
}

// True when a rainforest grows at the place. False while its climate is not known.
export function hasRainforestAt(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return false;
  }
  return isRainforestWith(climate.monthTemperatures, climate.monthRain);
}

// The rain of the monthCount months from coreStart (see findCoreStart).
function getCoreRain(monthRain, coreStart, monthCount = SEASON_CORE_MONTHS) {
  const coreRain = [];
  for (let step = 0; step < monthCount; step++) {
    coreRain.push(monthRain[getMonthAfter(coreStart, step)]);
  }
  return coreRain;
}

// True when the summer is dry (see DRY_SUMMER_BELOW_MM), with these month means and month rain in mm.
// Summer and winter are the 3 warmest and the 3 coldest months in a row: a simpler rule than
// Köppen's, which compares the warm and the cold half of the year. False when the rain is not known
// (null).
export function hasDrySummer(monthTemperatures, monthRain) {
  if (monthRain === null) {
    return false;
  }
  const summerRain = getCoreRain(monthRain, findCoreStart(monthTemperatures, 1));
  const winterRain = getCoreRain(monthRain, findCoreStart(monthTemperatures, -1));
  const driestSummer = Math.min(...summerRain);
  if (driestSummer < DRY_SUMMER_BELOW_MM && driestSummer < Math.max(...winterRain) / 3) {
    return true;
  }
  return false;
}

// The trees on the summer beach with these month means and month rain in mm (or null): "palms" in a
// warm place (see PALMS_COLDEST_FROM), "stonePines" on a coast with a mild winter and a hot, dry
// summer, like Istanbul (see HOT_SUMMER_FROM), "leafyTrees" where the winter is mild (see
// MILD_WINTER_ABOVE), like London, and "birch" where the winter is cold, like Oslo.
export function getBeachTreesWith(monthTemperatures, monthRain = null) {
  const coldest = Math.min(...monthTemperatures);
  if (coldest >= PALMS_COLDEST_FROM) {
    return "palms";
  }
  if (coldest <= MILD_WINTER_ABOVE) {
    return "birch";
  }
  if (
    Math.max(...monthTemperatures) >= HOT_SUMMER_FROM &&
    hasDrySummer(monthTemperatures, monthRain)
  ) {
    return "stonePines";
  }
  return "leafyTrees";
}

// The trees on the summer beach at the place (see getBeachTreesWith), or null while its climate is
// not known.
export function getBeachTreesAt(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return null;
  }
  return getBeachTreesWith(climate.monthTemperatures, climate.monthRain);
}

// The mean of the 12 month means, in degrees C.
function getYearMean(monthTemperatures) {
  return monthTemperatures.reduce((sum, temperature) => sum + temperature, 0) / 12;
}

// The rain limit of Köppen's dry climates, in mm a year (see DRY_MM_PER_DEGREE). The warm half of the
// year is the 6 warmest months in a row, so it works south of the equator too.
function getDryLimitMm(monthTemperatures, monthRain) {
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  const warmHalfStart = findCoreStart(monthTemperatures, 1, HALF_YEAR_MONTHS);
  const warmHalfRain = getCoreRain(monthRain, warmHalfStart, HALF_YEAR_MONTHS).reduce(
    (sum, rain) => sum + rain,
    0,
  );
  const limit = DRY_MM_PER_DEGREE * getYearMean(monthTemperatures);
  if (warmHalfRain >= WARM_HALF_RAIN_SHARE * yearRain) {
    return limit + DRY_MM_WARM_RAIN;
  }
  if (warmHalfRain > (1 - WARM_HALF_RAIN_SHARE) * yearRain) {
    return limit + DRY_MM_SPREAD_RAIN;
  }
  return limit;
}

// True when these month means and month rain in mm make a hot desert (Köppen's BWh, see
// HOT_DESERT_FROM): a mean of 18 °C or more, and less rain in the year than half the dry limit.
// Cairo (16 mm, 23 °C) and Phoenix (256 mm, 24 °C) are hot deserts. False when the rain is not known
// (null).
export function isHotDesertWith(monthTemperatures, monthRain) {
  if (monthRain === null || getYearMean(monthTemperatures) < HOT_DESERT_FROM) {
    return false;
  }
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  if (yearRain < getDryLimitMm(monthTemperatures, monthRain) / 2) {
    return true;
  }
  return false;
}

// True when the place is a hot desert. False while its climate is not known.
export function hasHotDesertAt(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return false;
  }
  return isHotDesertWith(climate.monthTemperatures, climate.monthRain);
}

// True when these month means and month rain in mm give a Mediterranean summer, with dry gold grass and
// olive trees (Köppen's Csa): a mild winter (see MILD_WINTER_ABOVE) that is not tropical (see
// RAINFOREST_COLDEST_FROM), a hot summer (see HOT_SUMMER_FROM) and a dry summer (see hasDrySummer).
// Not in a hot desert. Rome, Athens, Istanbul, Los Angeles and Perth have it. Seattle has a dry summer
// too, but a cool one. False when the rain is not known (null).
export function isMediterraneanWith(monthTemperatures, monthRain) {
  const coldest = Math.min(...monthTemperatures);
  if (coldest <= MILD_WINTER_ABOVE || coldest >= RAINFOREST_COLDEST_FROM) {
    return false;
  }
  if (Math.max(...monthTemperatures) < HOT_SUMMER_FROM) {
    return false;
  }
  if (
    !hasDrySummer(monthTemperatures, monthRain) ||
    isHotDesertWith(monthTemperatures, monthRain)
  ) {
    return false;
  }
  return true;
}

// True when the place has a Mediterranean summer. False while its climate is not known.
export function hasMediterraneanAt(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return false;
  }
  return isMediterraneanWith(climate.monthTemperatures, climate.monthRain);
}
