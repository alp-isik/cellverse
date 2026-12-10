// Works out when the sun rises and sets, and where the sun or moon is in the sky.

import { getTestValue } from "../../core/test-values.js";
import { getShownDate, getShownUtcOffsetMinutes, toShownTime } from "../../core/time.js";
import { HORIZON_Y, WIDTH } from "../drawing/canvas.js";
import { toRadians, wrap } from "../drawing/math.js";
import { refreshWeather } from "../weather/weather.js";
import { showSkylineForCity } from "../places/skyline.js";
import { findCity, findPlaceName, getCityLabel, getCoordinatesLabel } from "../../core/geocoding.js";
import { isObject, isOnEarth, readSavedJson } from "../../core/checks.js";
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

// How high the sun or moon climbs above the horizon, in grid steps.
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

// True for a saved answer: { latitude, longitude } or "declined".
function isSavedPlace(saved) {
  if (saved === "declined" || (isObject(saved) && isOnEarth(saved.latitude, saved.longitude))) {
    return true;
  }
  return false;
}

function savePlace(answer) {
  try {
    localStorage.setItem(SAVED_PLACE_KEY, JSON.stringify(answer));
  } catch {
    // The answer is not saved, so the page asks again on the next visit.
  }
}

// True while the name of the visitor's own place is not known because the lookup failed, for example
// without the network. Then each weather refresh asks again (findMissingPlaceName, see weather.js).
let isPlaceNameMissing = false;

// Finds the name and the population of the visitor's own place, the same way as for a searched city:
// the name from the coordinates, then the city by that name (see core/geocoding.js).
// Until then, and without the network, the coordinates are the name.
export async function findRealPlaceName() {
  place.name = getCoordinatesLabel(place.latitude, place.longitude);
  place.city = null;
  showSkylineForCity(null);
  await lookUpRealPlaceName();
}

// Asks again for the name of the own place, when the last lookup failed and the own place still shows.
// BigDataCloud is asked only until it answers once: findPlaceName saves the answer (see geocoding.js).
export function findMissingPlaceName() {
  if (!isPlaceNameMissing || place.isSearchedCity) {
    return;
  }
  lookUpRealPlaceName();
}

// The lookup for findRealPlaceName. If it fails, isPlaceNameMissing marks it for the next try.
async function lookUpRealPlaceName() {
  const latitude = place.latitude;
  const longitude = place.longitude;
  isPlaceNameMissing = false;
  try {
    const placeName = await findPlaceName(latitude, longitude);
    // A city from the search keeps its name. The house button asks again (see city-search.js).
    if (placeName === null || place.isSearchedCity) {
      return;
    }
    place.name = getCityLabel({ name: placeName.name, country: placeName.countryName });
    const city = await findCity(placeName.name, placeName.countryCode);
    if (city === null || place.isSearchedCity) {
      return;
    }
    place.name = getCityLabel(city);
    place.city = city;
    showSkylineForCity(city);
  } catch {
    // No network: the place keeps the name it has, and the next weather refresh asks again.
    isPlaceNameMissing = true;
  }
}

// Moves the page to the visitor's own place and finds its name.
function showRealPlace(latitude, longitude) {
  place.latitude = latitude;
  place.longitude = longitude;
  findRealPlaceName();
}

// The location the browser gave while a searched city showed, or null. The house button goes there.
let locationFoundDuringSearch = null;

// For the house button, after it put back the own place (see city-search.js). If the browser gave the
// real location while the searched city showed, the page moves there now. Returns true when it did.
export function showLocationFoundDuringSearch() {
  if (locationFoundDuringSearch === null) {
    return false;
  }
  showRealPlace(locationFoundDuringSearch.latitude, locationFoundDuringSearch.longitude);
  locationFoundDuringSearch = null;
  return true;
}

// Uses the saved answer if there is one. Otherwise the browser asks the user, one time.
// If the user says no, the clock keeps Oslo.
export function askForRealLocation() {
  showSkylineForCity(place.city);
  const savedPlace = readSavedJson(SAVED_PLACE_KEY, isSavedPlace);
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
      // Rounded to 3 decimals, about 100 m: no part of the page needs more (see the privacy part of
      // the README), so the browser does not keep where the visitor lives.
      const latitude = Number(position.coords.latitude.toFixed(3));
      const longitude = Number(position.coords.longitude.toFixed(3));
      savePlace({ latitude: latitude, longitude: longitude });
      // A city from the search stays. The house button goes to the real place.
      if (place.isSearchedCity) {
        locationFoundDuringSearch = { latitude: latitude, longitude: longitude };
        return;
      }
      showRealPlace(latitude, longitude);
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

// The day of the year in the shown time zone: 1 on 1 January. It counts in UTC, so a clock change
// does not make a day 23 hours long.
function getDayOfYear(date) {
  const shown = toShownTime(date);
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const shownDay = Date.UTC(shown.getFullYear(), shown.getMonth(), shown.getDate());
  return (shownDay - Date.UTC(shown.getFullYear(), 0, 0)) / millisecondsPerDay;
}

// Returns the sun times of a day, as local decimal hours, for example 8.5 for 08:30:
// - sunrise, sunset and solarNoon, the hour when the sun is highest. A sunrise can be before 0 and a
//   sunset after 24 (Tromsø in May), so count from midday (getHoursFromNoon), or wrap with wrapHour.
// - halfDayHours: the hours from sunrise to midday, and from midday to sunset.
// - highestAngle: how high the sun gets at midday, in degrees above the horizon (below it when negative).
// - polar: "night" on a day when the sun does not rise (polar night), "day" on a day when it does not
//   set (midnight sun), and null on other days. A polar night has its sunrise and sunset at midday, so
//   the day lasts 0 hours. A midnight sun has them 12 hours before and after midday, so it lasts 24.
// - latitude and declination, for getSunHeight.
// This is the "sunrise equation". It is correct to within a few minutes.
export function getSunTimes(date, latitude, longitude) {
  const dayOfYear = getDayOfYear(date);

  // How far north or south of the equator the sun is today, in degrees.
  const sunDeclination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));

  // The sun runs up to 16 minutes early or late during the year.
  const yearAngle = (2 * Math.PI * (dayOfYear - 81)) / 364;
  const equationOfTimeMinutes =
    9.87 * Math.sin(2 * yearAngle) - 7.53 * Math.cos(yearAngle) - 1.5 * Math.sin(yearAngle);

  // The sun times are in the shown time zone: the computer's own, or a searched city's (see time.js).
  const timeZoneHours = getShownUtcOffsetMinutes(date) / 60;
  const solarNoonAnyDay = 12 - longitude / 15 - equationOfTimeMinutes / 60 + timeZoneHours;
  // Kept from 0 to 24: in Samoa (UTC+13 at 172 degrees west) the sum is about 36.5, a day too late.
  const solarNoon = wrapHour(solarNoonAnyDay);
  const sunTimes = {
    sunrise: solarNoon,
    sunset: solarNoon,
    solarNoon: solarNoon,
    halfDayHours: 0,
    highestAngle: 90 - Math.abs(latitude - sunDeclination),
    polar: null,
    latitude: latitude,
    declination: sunDeclination,
  };

  // The sun counts as up when its top edge shows. -0.833 degrees covers that
  // and the way the air bends the light.
  const sunAngleAtSunrise = toRadians(-0.833);
  const latitudeAngle = toRadians(latitude);
  const declinationAngle = toRadians(sunDeclination);
  const cosHourAngle =
    (Math.sin(sunAngleAtSunrise) - Math.sin(latitudeAngle) * Math.sin(declinationAngle)) /
    (Math.cos(latitudeAngle) * Math.cos(declinationAngle));

  // The sun stays under the horizon all day.
  if (cosHourAngle > 1) {
    sunTimes.polar = "night";
    return sunTimes;
  }
  // The sun stays over the horizon all day.
  if (cosHourAngle < -1) {
    sunTimes.polar = "day";
    sunTimes.sunrise = solarNoon - 12;
    sunTimes.sunset = solarNoon + 12;
    sunTimes.halfDayHours = 12;
    return sunTimes;
  }

  // Hours from sunrise to midday. The Earth turns 15 degrees each hour.
  const halfDayHours = (Math.acos(cosHourAngle) * 180) / Math.PI / 15;
  sunTimes.sunrise = solarNoon - halfDayHours;
  sunTimes.sunset = solarNoon + halfDayHours;
  sunTimes.halfDayHours = halfDayHours;
  return sunTimes;
}

// How high the sun is at an hour of the day, in degrees above the horizon (below it when negative).
// The Earth turns 15 degrees each hour, so the hour angle is 15 degrees for each hour from midday.
export function getSunHeight(hour, sunTimes) {
  const hourAngle = toRadians((hour - sunTimes.solarNoon) * 15);
  const latitudeAngle = toRadians(sunTimes.latitude);
  const declinationAngle = toRadians(sunTimes.declination);
  const sinHeight =
    Math.sin(latitudeAngle) * Math.sin(declinationAngle) +
    Math.cos(latitudeAngle) * Math.cos(declinationAngle) * Math.cos(hourAngle);
  return (Math.asin(sinHeight) * 180) / Math.PI;
}

// The hours from midday to the hour, from -12 to 12, counted around midnight. Near the midnight sun
// weeks the sunset can be after midnight (Tromsø on 18 May: 24.3, so 00:18), and a sunrise can be
// before it. Counted from midday, 00:10 is just before that sunset, not 24 hours before it.
export function getHoursFromNoon(hour, sunTimes) {
  return wrapHour(hour - sunTimes.solarNoon + 12) - 12;
}

// An hour kept from 0 up to 24: 24.3 is 0.3, and -1 is 23.
export function wrapHour(hour) {
  return wrap(hour, 24);
}

export function isSunUp(hour, sunTimes) {
  if (sunTimes.polar === "day") {
    return true;
  }
  if (sunTimes.polar === "night") {
    return false;
  }
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const halfDay = sunTimes.halfDayHours;
  if (hoursFromNoon >= -halfDay && hoursFromNoon < halfDay) {
    return true;
  }
  return false;
}

// Returns "dawn", "day", "dusk" or "night". A polar night is night all day, and a midnight sun is day
// all day. Their sky follows the real height of the sun (see getSkyColors in sky.js).
export function getTimeOfDay(hour, sunTimes) {
  if (sunTimes.polar === "night") {
    return "night";
  }
  if (sunTimes.polar === "day") {
    return "day";
  }
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const halfDay = sunTimes.halfDayHours;
  if (hoursFromNoon < -halfDay - TWILIGHT_HOURS || hoursFromNoon >= halfDay + TWILIGHT_HOURS) {
    return "night";
  }
  if (hoursFromNoon < -halfDay + GOLDEN_HOURS) {
    return "dawn";
  }
  if (hoursFromNoon < halfDay - GOLDEN_HOURS) {
    return "day";
  }
  return "dusk";
}

// The sun (or the moon at night) moves in an arc:
// it comes up on the left, is highest in the middle, and goes down on the right.
// The sun's arc follows its real height, so a winter sun in the north stays low.
// Under the midnight sun, the sun crosses the sky once in 24 hours, from one midnight (its sunrise) to the
// next, at its real height: low at midnight and highest at midday. In a polar night, the moon does the
// same, highest at midnight.
export function getSkyLightPosition(hour, sunTimes) {
  if (sunTimes.polar === "day") {
    const dayProgress = wrapHour(hour - sunTimes.sunrise) / 24;
    const sunHeight = Math.round(SUN_ARC_HEIGHT * Math.sin(toRadians(getSunHeight(hour, sunTimes))));
    return {
      x: Math.round(20 + dayProgress * (WIDTH - 40)),
      y: HORIZON_Y - 6 - sunHeight,
    };
  }

  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const halfDay = sunTimes.halfDayHours;
  let progress;
  let arcHeight;
  if (isSunUp(hour, sunTimes)) {
    progress = (hoursFromNoon + halfDay) / (2 * halfDay);
    const realArcHeight = Math.round(SUN_ARC_HEIGHT * Math.sin(toRadians(sunTimes.highestAngle)));
    arcHeight = Math.max(MIN_SUN_ARC_HEIGHT, realArcHeight);
  } else {
    const nightLength = 24 - 2 * halfDay;
    const hoursSinceSunset = wrapHour(hoursFromNoon - halfDay);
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
  return getShownDate(toShownTime(now).getFullYear(), getMiddleMonthOfSeason(testSeason), 15, 12);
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
