// Works out when the sun rises and sets, and where the sun or moon is in the sky, on the day the sun
// follows: today, or a day in the middle of a test season.

import { getTestValue } from "../../core/test-values.js";
import { getShownDate, getShownUtcOffsetMinutes, toShownTime } from "../../core/time.js";
import { HORIZON_Y, WIDTH } from "../drawing/canvas.js";
import { easeInOut, toRadians, wrap } from "../../core/math.js";
import { getPlaceSeasons } from "../../place/climate.js";
import { getMiddleMonthOf } from "../../place/climate-rules.js";
import { place } from "../../place/place.js";
import { getPlaceInSky, getSun, toHalfTurn } from "./almanac.js";

// How high the sun or moon climbs above the horizon, in grid steps.
// SUN_ARC_HEIGHT is for a sun straight overhead. A lower sun climbs less. The screen shows the sky
// from row VIEW_TOP down (see canvas.js). With this arc, the summer sun of Oslo at noon fits under the
// top of the screen with its glow. A higher sun reaches past it.
const SUN_ARC_HEIGHT = 70;

const HOUR_MS = 60 * 60 * 1000;

// The sky still has light while the sun is less than this many degrees under the horizon (the civil twilight), and a sun less
// than this many degrees over it gives a warm light.
export const TWILIGHT_DEGREES = 6;

// Returns the sun times of a day, as local decimal hours, for example 8.5 for 08:30:
// - sunrise, sunset and solarNoon, the hour when the sun is highest. A sunrise can be before 0 and a
//   sunset after 24 (Tromsø in May), so count from midday (getHoursFromNoon), or wrap with wrapHour.
// - halfDayHours: the hours from sunrise to midday, and from midday to sunset.
// - highestAngle: how high the sun gets at midday, in degrees above the horizon (below it when negative).
// - polar: "night" on a day when the sun does not rise (polar night), "day" on a day when it does not
//   set (midnight sun), and null on other days. A polar night has its sunrise and sunset at midday, so
//   the day lasts 0 hours. A midnight sun has them 12 hours before and after midday, so it lasts 24.
// - latitude and declination, for getSunHeight.
// The sun moves a little between the stars all day: it is taken at midday, so a day has one set of times.
export function getSunTimes(date, latitude, longitude) {
  // The sun times are in the shown time zone: the computer's own, or a searched city's (see time.js).
  const timeZoneHours = getShownUtcOffsetMinutes(date) / 60;
  const shown = toShownTime(date);
  const midnight = Date.UTC(shown.getFullYear(), shown.getMonth(), shown.getDate());
  const meanNoon = 12 - longitude / 15;
  // Kept from 0 to 24: in Samoa (UTC+13 at 172 degrees west) the sum is about 36.5, a day too late.
  const noonHour = wrapHour(meanNoon + timeZoneHours) - timeZoneHours;
  const { declination: sunDeclination, early } = getSun(new Date(midnight + noonHour * HOUR_MS));
  const solarNoon = wrapHour(meanNoon + timeZoneHours - early);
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
  return getSunPlace(hour, sunTimes).height;
}

// The place of the sun: { height, azimuth }. azimuth: on the compass, in degrees from the north over the east: 180 is the south.
export function getSunPlace(hour, sunTimes) {
  return getPlaceInSky((hour - sunTimes.solarNoon) * 15, sunTimes.declination, sunTimes.latitude);
}

// The hours from midday to the hour, from -12 to 12, counted around midnight. Near the midnight sun
// weeks the sunset can be after midnight (Tromsø on 17 May: 24.2, so 00:13), and a sunrise can be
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
// all day. Their sky follows the real height of the sun (see getSkyColors in sky-colors.js).
export function getTimeOfDay(hour, sunTimes) {
  if (sunTimes.polar === "night") {
    return "night";
  }
  if (sunTimes.polar === "day") {
    return "day";
  }
  const height = getSunHeight(hour, sunTimes);
  if (height < -TWILIGHT_DEGREES) {
    return "night";
  }
  if (height > TWILIGHT_DEGREES) {
    return "day";
  }
  return getHoursFromNoon(hour, sunTimes) < 0 ? "dawn" : "dusk";
}

// A picture with no compass of its own looks to the noon sun: to the south, and in the south of the Earth to the north. It is
// a wide one, like a panorama: what stands beside us and behind us is pressed together at its edges, so a low sun is in it in
// every month. SPARE: how far outside the picture the north is. PRESSED: how much more
// room the front has than the back.
const SPARE = 12;
const PRESSED = 0.8;
// A body this high and behind us goes over our heads, and not around us.
const OVERHEAD_FROM = 20;
const OVERHEAD_AT = 50;

// Where a body of the sky stands in that picture, in grid steps: { x, y }. height and azimuth: see getPlaceInSky.
export function getPlaceInPicture({ height, azimuth }, latitude) {
  const aside = toRadians(toHalfTurn(azimuth - (latitude < 0 ? 0 : 180)));
  const share = easeInOut(
    Math.min(1, Math.max(0, (height - OVERHEAD_FROM) / (OVERHEAD_AT - OVERHEAD_FROM))),
  );
  const ahead = Math.cos(aside) * (Math.cos(aside) < 0 ? 1 - 2 * share : 1);
  const turn = Math.atan2(Math.sin(aside), ahead) / Math.PI;
  const way = (Math.abs(turn) * (1 + PRESSED)) / (1 + PRESSED * Math.abs(turn));
  return {
    x: WIDTH / 2 + Math.sign(turn) * (WIDTH / 2 + SPARE) * way,
    y: HORIZON_Y - 6 - SUN_ARC_HEIGHT * Math.sin(toRadians(height)),
  };
}

// Where the sun stands in that picture, in whole grid steps. The painted views are finer.
export function getSkyLightPosition(hour, sunTimes) {
  const { x, y } = getPlaceInPicture(getSunPlace(hour, sunTimes), sunTimes.latitude);
  return { x: Math.round(x), y: Math.round(y) };
}

// Counted from 0: 0 is January. The middle month of each season in the north, by the calendar.
const MIDDLE_MONTH_OF_SEASON = {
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

// The sun times of the day the sun follows (see getSunDate) at the shown place.
export function getPlaceSunTimes(now) {
  return getSunTimes(getSunDate(now), place.latitude, place.longitude);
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
