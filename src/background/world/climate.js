// The climate of the shown place: which season each month of the year really is there.
// The page asks the free Open-Meteo climate API once per place for the mean temperature of each
// month, and picks the seasons from it with pickSeasonOfEachMonth. Singapore is summer all year,
// Istanbul gets no snow scene, and Tromsø gets a long winter.
// Until the answer comes, or without the network, the season follows the calendar (see season.js).

import { getTestValue } from "../../core/test-values.js";

// For testing: ?climate=tropical (summer all year) or ?climate=mild (no snowy winter), with the month
// means of Singapore and Istanbul (see tests/climate.test.js).
const TEST_CLIMATES = {
  tropical: [26.0, 26.5, 27.1, 27.4, 28.0, 27.8, 27.4, 27.3, 27.3, 27.1, 26.7, 26.4],
  mild: [6.5, 6.7, 9.0, 11.7, 18.0, 22.0, 24.6, 25.2, 21.3, 16.9, 11.9, 7.5],
};

// A month this warm or warmer is summer, in degrees C (mean of the whole month).
const SUMMER_FROM = 20;
// A month below this is winter.
const FROST_BELOW = 0;
// The snowy winter shows only where the coldest month is below this. Where it is milder, like in
// London or Istanbul, snow seldom stays, so the cold months are autumn and spring.
const SNOW_WINTER_BELOW = 3;
// The fewest months of summer and of winter: the 3 warmest or coldest months in a row.
const SEASON_CORE_MONTHS = 3;
// Snow can fall, at least now and then, only where the coldest month is below this. Rome (8 °C) and
// Istanbul (6 °C) get snow some years. Lisbon, Sydney and Cairo (11-14 °C) almost never do.
const SNOW_POSSIBLE_BELOW = 10;

// The month after or before month, around the year: after 11 (December) comes 0 (January).
function getMonthAfter(month, steps) {
  return (((month + steps) % 12) + 12) % 12;
}

// The first month of the 3 months in a row with the highest sum (sign 1), or the lowest (sign -1).
function findCoreStart(monthTemperatures, sign) {
  let bestStart = 0;
  let bestSum = -Infinity;
  for (let start = 0; start < 12; start++) {
    let sum = 0;
    for (let step = 0; step < SEASON_CORE_MONTHS; step++) {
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
    } else if (freeMonths > 2 && seasons[before] === null && isPartOfSeason(monthTemperatures[before])) {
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
  const summerEnd = seasons.findIndex((name, month) => name === "summer" && seasons[getMonthAfter(month, 1)] !== "summer");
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

// Returns the season of each month, from 0 (January) to 11 (December), for the mean temperature of
// each month in degrees C. It also works south of the equator, because it follows the temperature.
export function pickSeasonOfEachMonth(monthTemperatures) {
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (warmest < FROST_BELOW) {
    return new Array(12).fill("winter");
  }
  if (coldest >= SUMMER_FROM) {
    return new Array(12).fill("summer");
  }

  const seasons = new Array(12).fill(null);
  markSeason(seasons, monthTemperatures, findCoreStart(monthTemperatures, 1), "summer", (temperature) => temperature >= SUMMER_FROM);
  // Winter needs room for its 3 months and one month of spring and autumn around it.
  const freeMonths = seasons.filter((name) => name === null).length;
  if (coldest < SNOW_WINTER_BELOW && freeMonths >= SEASON_CORE_MONTHS + 2) {
    markSeason(seasons, monthTemperatures, findCoreStart(monthTemperatures, -1), "winter", (temperature) => temperature < FROST_BELOW);
  }
  fillSpringAndAutumn(seasons, monthTemperatures);
  return seasons;
}

// The middle month of a season in seasons (the season of each month), or null when the season is not
// there or lasts all year. A season can run over the new year, like a winter from November to March.
export function getMiddleMonthOf(seasons, season) {
  const firstMonth = seasons.findIndex((name, month) => name === season && seasons[getMonthAfter(month, -1)] !== season);
  if (firstMonth === -1) {
    return null;
  }
  let length = 0;
  while (length < 12 && seasons[getMonthAfter(firstMonth, length)] === season) {
    length += 1;
  }
  return getMonthAfter(firstMonth, Math.floor(length / 2));
}

// The answer for each place, by its key (see getPlaceKey): the climate of the place (see makeClimate),
// "asking" while the request runs, or the time of a failed request. Kept for the whole visit, and in the browser
// (localStorage), so a place is asked only once.
const climateByPlace = {};
const SAVED_CLIMATE_KEY_START = "pixel-window climate ";
// After a failed request, the climate is asked again after this many seconds.
const RETRY_SECONDS = 60;
// The 10 years the mean temperatures come from, and the climate model they come from.
const CLIMATE_YEARS = { start: "2010-01-01", end: "2019-12-31" };
const CLIMATE_MODEL = "EC_Earth3P_HR";

// The climate changes little over 10 km, so the place is rounded to a tenth of a degree.
function getPlaceKey(latitude, longitude) {
  return latitude.toFixed(1) + "," + longitude.toFixed(1);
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

// The climate of a place: the mean temperature of each month, and the season of each month from it.
function makeClimate(monthTemperatures) {
  return { monthTemperatures, seasons: pickSeasonOfEachMonth(monthTemperatures) };
}

function isMonthTemperatures(value) {
  if (Array.isArray(value) && value.length === 12 && value.every((temperature) => Number.isFinite(temperature))) {
    return true;
  }
  return false;
}

// localStorage can be blocked, for example in a private window. Then nothing is saved.
// The browser keeps the month means. An older save of only the seasons is asked again.
function readSavedClimate(key) {
  try {
    const savedText = localStorage.getItem(SAVED_CLIMATE_KEY_START + key);
    if (savedText === null) {
      return null;
    }
    const monthTemperatures = JSON.parse(savedText);
    if (isMonthTemperatures(monthTemperatures)) {
      return makeClimate(monthTemperatures);
    }
    return null;
  } catch {
    return null;
  }
}

function saveClimate(key, climate) {
  try {
    localStorage.setItem(SAVED_CLIMATE_KEY_START + key, JSON.stringify(climate.monthTemperatures));
  } catch {
    // Not saved. The page asks again on the next visit.
  }
}

async function askForClimate(key, latitude, longitude) {
  climateByPlace[key] = "asking";
  const params = new URLSearchParams({
    latitude: latitude.toFixed(1),
    longitude: longitude.toFixed(1),
    start_date: CLIMATE_YEARS.start,
    end_date: CLIMATE_YEARS.end,
    models: CLIMATE_MODEL,
    daily: "temperature_2m_mean",
  });
  try {
    const response = await fetch("https://climate-api.open-meteo.com/v1/climate?" + params.toString());
    if (!response.ok) {
      climateByPlace[key] = Date.now();
      return;
    }
    const answer = await response.json();
    const monthTemperatures = getMonthMeans(answer.daily.time, answer.daily.temperature_2m_mean);
    if (!isMonthTemperatures(monthTemperatures)) {
      climateByPlace[key] = Date.now();
      return;
    }
    const climate = makeClimate(monthTemperatures);
    climateByPlace[key] = climate;
    saveClimate(key, climate);
  } catch {
    // No network, or a broken answer. The season follows the calendar, and the page asks again soon.
    climateByPlace[key] = Date.now();
  }
}

// Returns the climate of the place (see makeClimate), or null while it is not known. The first call
// for a place starts the request, so the page asks again by itself when the place changes.
function getPlaceClimate(latitude, longitude) {
  const testClimate = getTestValue("climate");
  if (Object.hasOwn(TEST_CLIMATES, testClimate)) {
    return makeClimate(TEST_CLIMATES[testClimate]);
  }
  const key = getPlaceKey(latitude, longitude);
  let answer = climateByPlace[key];
  if (answer === undefined) {
    answer = readSavedClimate(key);
    if (answer !== null) {
      climateByPlace[key] = answer;
    }
  }
  if (typeof answer === "object" && answer !== null) {
    return answer;
  }
  const isFailedLongAgo = typeof answer === "number" && Date.now() - answer > RETRY_SECONDS * 1000;
  if (answer === null || answer === undefined || isFailedLongAgo) {
    askForClimate(key, latitude, longitude);
  }
  return null;
}

// Returns the season of each month at the place, or null while it is not known.
export function getPlaceSeasons(latitude, longitude) {
  const climate = getPlaceClimate(latitude, longitude);
  if (climate === null) {
    return null;
  }
  return climate.seasons;
}

// True when the weather kind (see WEATHER_LOOKS in weather.js) can happen with these month means.
// Snow needs a cool winter. Rain and storms need a month that thaws, so a place that never thaws, like
// inner Antarctica, gets only snow. Clear, cloudy, overcast and fog happen everywhere.
export function isWeatherPossibleWith(monthTemperatures, kind) {
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (kind === "snow") {
    if (coldest < SNOW_POSSIBLE_BELOW) {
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
  return isWeatherPossibleWith(climate.monthTemperatures, kind);
}
