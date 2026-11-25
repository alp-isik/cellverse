// Works out when the sun rises and sets, and where the sun or moon is in the sky.

import { getTestValue } from "../../core/test-values.js";
import { getShownUtcOffsetMinutes } from "../../core/time.js";
import { HORIZON_Y, WIDTH } from "../drawing/canvas.js";
import { toRadians } from "../drawing/math.js";
import { refreshWeather } from "../weather/weather.js";
import { showSkylineForCity } from "../places/skyline.js";
import { findCity, findPlaceName, getCityLabel, getCoordinatesLabel } from "../../core/geocoding.js";
import { getMiddleMonthOf, getPlaceSeasons } from "../world/climate.js";

// The start place, Oslo, as the geocoding API gives it (see core/geocoding.js), so the page knows its
// population, country and region without the network. "PPLC" marks a capital.
const START_CITY = {
  name: "Oslo",
  country: "Norway",
  country_code: "NO",
  admin1: "Oslo",
  feature_code: "PPLC",
  latitude: 59.91,
  longitude: 10.75,
  population: 1082575,
};

// The place the page shows. If the browser shares the real location, it replaces Oslo.
// name is shown in the widget under the clock. city is the geocoding answer for the place, or null
// while it is not known. isSearchedCity is true while the page shows a city from the search
// (see city-search.js).
export const place = {
  latitude: START_CITY.latitude,
  longitude: START_CITY.longitude,
  name: getCityLabel(START_CITY),
  city: START_CITY,
  isSearchedCity: false,
};

// Used on days when the sun does not rise or does not set (near the poles).
const FALLBACK_SUN_TIMES = { sunrise: 6, sunset: 20, highestAngle: 45 };

// How high the sun or moon climbs above the horizon, in canvas pixels.
// SUN_ARC_HEIGHT is for a sun straight overhead. A lower sun climbs less.
const SUN_ARC_HEIGHT = 80;
const MIN_SUN_ARC_HEIGHT = 10;
const MOON_ARC_HEIGHT = 70;

// Dawn starts this many hours before sunrise. Dusk ends this many hours after sunset.
export const TWILIGHT_HOURS = 0.5;
// Dawn and dusk last this many hours while the sun is up.
export const GOLDEN_HOURS = 1.5;

// The answer to the location question is saved in the browser (localStorage), so the page asks only once.
// Chrome does not remember the answer for a page opened from a file, so without this it asks on every visit.
const SAVED_PLACE_KEY = "digitalClockPlace";

// Returns the saved answer: { latitude, longitude }, "declined", or null when there is none.
// localStorage can be blocked, for example in a private window. Then there is no saved answer.
function readSavedPlace() {
  try {
    const savedText = localStorage.getItem(SAVED_PLACE_KEY);
    if (savedText === null) {
      return null;
    }
    return JSON.parse(savedText);
  } catch {
    return null;
  }
}

function savePlace(answer) {
  try {
    localStorage.setItem(SAVED_PLACE_KEY, JSON.stringify(answer));
  } catch {
    // The answer is not saved, so the page asks again on the next visit.
  }
}

// Finds the name and the population of the visitor's own place, the same way as for a searched city:
// the name from the coordinates, then the city by that name (see core/geocoding.js).
// Until then, and without the network, the coordinates are the name.
export async function findRealPlaceName() {
  const latitude = place.latitude;
  const longitude = place.longitude;
  place.name = getCoordinatesLabel(latitude, longitude);
  place.city = null;
  showSkylineForCity(null);
  try {
    const placeName = await findPlaceName(latitude, longitude);
    // A city from the search keeps its name. The house button asks again (see city-search.js).
    if (placeName === null || place.isSearchedCity) {
      return;
    }
    place.name = placeName.name + ", " + placeName.countryName;
    const city = await findCity(placeName.name, placeName.countryCode);
    if (city === null || place.isSearchedCity) {
      return;
    }
    place.name = getCityLabel(city);
    place.city = city;
    showSkylineForCity(city);
  } catch {
    // No network: the place keeps the name it has.
  }
}

// Moves the page to the visitor's own place and finds its name.
function showRealPlace(latitude, longitude) {
  place.latitude = latitude;
  place.longitude = longitude;
  findRealPlaceName();
}

// Uses the saved answer if there is one. Otherwise the browser asks the user, one time.
// If the user says no, the clock keeps Oslo.
export function askForRealLocation() {
  showSkylineForCity(place.city);
  const savedPlace = readSavedPlace();
  if (savedPlace === "declined") {
    return;
  }
  if (savedPlace !== null) {
    showRealPlace(savedPlace.latitude, savedPlace.longitude);
    return;
  }
  if (!navigator.geolocation) {
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      savePlace({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      // A city from the search stays. The real place is used from the next visit.
      if (place.isSearchedCity) {
        return;
      }
      showRealPlace(position.coords.latitude, position.coords.longitude);
      // The weather was for Oslo until now, so ask for the weather of the real place.
      refreshWeather();
    },
    (error) => {
      // Save only a real no. If the location just failed, the page tries again next time.
      if (error.code === error.PERMISSION_DENIED) {
        savePlace("declined");
      }
    }
  );
}

function getDayOfYear(date) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((date - startOfYear) / millisecondsPerDay);
}

// Returns sunrise and sunset as local decimal hours, for example 8.5 for 08:30,
// and highestAngle: how high the sun gets at midday, in degrees above the horizon.
// This is the "sunrise equation". It is correct to within a few minutes.
export function getSunTimes(date, latitude, longitude) {
  const dayOfYear = getDayOfYear(date);

  // How far north or south of the equator the sun is today, in degrees.
  const sunDeclination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));

  // The sun runs up to 16 minutes early or late during the year.
  const yearAngle = (2 * Math.PI * (dayOfYear - 81)) / 364;
  const equationOfTimeMinutes =
    9.87 * Math.sin(2 * yearAngle) - 7.53 * Math.cos(yearAngle) - 1.5 * Math.sin(yearAngle);

  // The sun counts as up when its top edge shows. -0.833 degrees covers that
  // and the way the air bends the light.
  const sunAngleAtSunrise = toRadians(-0.833);
  const latitudeAngle = toRadians(latitude);
  const declinationAngle = toRadians(sunDeclination);
  const cosHourAngle =
    (Math.sin(sunAngleAtSunrise) - Math.sin(latitudeAngle) * Math.sin(declinationAngle)) /
    (Math.cos(latitudeAngle) * Math.cos(declinationAngle));

  if (cosHourAngle < -1 || cosHourAngle > 1) {
    return FALLBACK_SUN_TIMES;
  }

  // Hours from sunrise to midday. The Earth turns 15 degrees each hour.
  const halfDayHours = (Math.acos(cosHourAngle) * 180) / Math.PI / 15;
  // The sun times are in the shown time zone: the computer's own, or a searched city's (see time.js).
  const timeZoneHours = getShownUtcOffsetMinutes(date) / 60;
  const solarNoon = 12 - longitude / 15 - equationOfTimeMinutes / 60 + timeZoneHours;

  return {
    sunrise: solarNoon - halfDayHours,
    sunset: solarNoon + halfDayHours,
    highestAngle: 90 - Math.abs(latitude - sunDeclination),
  };
}

export function isSunUp(hour, sunTimes) {
  if (hour >= sunTimes.sunrise && hour < sunTimes.sunset) {
    return true;
  }
  return false;
}

// Returns "dawn", "day", "dusk" or "night".
export function getTimeOfDay(hour, sunTimes) {
  if (hour < sunTimes.sunrise - TWILIGHT_HOURS || hour >= sunTimes.sunset + TWILIGHT_HOURS) {
    return "night";
  }
  if (hour < sunTimes.sunrise + GOLDEN_HOURS) {
    return "dawn";
  }
  if (hour < sunTimes.sunset - GOLDEN_HOURS) {
    return "day";
  }
  return "dusk";
}

// The sun (or the moon at night) moves in an arc:
// it comes up on the left, is highest in the middle, and goes down on the right.
// The sun's arc follows its real height, so a winter sun in the north stays low.
export function getSkyLightPosition(hour, sunTimes) {
  let progress;
  let arcHeight;
  if (isSunUp(hour, sunTimes)) {
    progress = (hour - sunTimes.sunrise) / (sunTimes.sunset - sunTimes.sunrise);
    const realArcHeight = Math.round(SUN_ARC_HEIGHT * Math.sin(toRadians(sunTimes.highestAngle)));
    arcHeight = Math.max(MIN_SUN_ARC_HEIGHT, realArcHeight);
  } else {
    const nightLength = 24 - (sunTimes.sunset - sunTimes.sunrise);
    const hoursSinceSunset = (hour - sunTimes.sunset + 24) % 24;
    progress = hoursSinceSunset / nightLength;
    arcHeight = MOON_ARC_HEIGHT;
  }

  return {
    x: Math.round(20 + progress * (WIDTH - 40)),
    y: Math.round(HORIZON_Y - 6 - Math.sin(progress * Math.PI) * arcHeight),
  };
}

// Counted from 0: 0 is January. The middle month of each season in the north, by the calendar.
export const MIDDLE_MONTH_OF_SEASON = {
  spring: 3,
  summer: 6,
  autumn: 9,
  winter: 0,
};

// Returns the season from ?season= in the address, or null if there is no valid one.
export function getTestSeason() {
  const testSeason = getTestValue("season");
  if (Object.keys(MIDDLE_MONTH_OF_SEASON).includes(testSeason)) {
    return testSeason;
  }
  return null;
}

// The date the sun follows. With ?season= set, it is the 15th of a month in the middle
// of that season, so a test of summer gets long summer days.
export function getSunDate(now) {
  const testSeason = getTestSeason();
  if (testSeason === null) {
    return now;
  }
  return new Date(now.getFullYear(), getMiddleMonthOfSeason(testSeason), 15);
}

// The middle month of a season at the shown place, counted from 0 (January), for a day in that season.
// It follows the climate of the place (see climate.js). Without it, it follows the calendar, 6 months
// later south of the equator: summer in Sydney is in January.
export function getMiddleMonthOfSeason(season) {
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
  if (placeSeasons !== null) {
    const middleMonth = getMiddleMonthOf(placeSeasons, season);
    if (middleMonth !== null) {
      return middleMonth;
    }
  }
  if (place.latitude < 0) {
    return (MIDDLE_MONTH_OF_SEASON[season] + 6) % 12;
  }
  return MIDDLE_MONTH_OF_SEASON[season];
}
