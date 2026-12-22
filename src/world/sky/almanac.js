// Where the sun and the moon really stand between the stars, from the date. The low precision formulas of the Astronomical
// Almanac: the sun of page C5, good to 0.01 degrees, and the moon of page D22, good to 0.3 degrees.

import { toRadians, wrap } from "../../core/math.js";

const sin = (degrees) => Math.sin(toRadians(degrees));
const cos = (degrees) => Math.cos(toRadians(degrees));
const toDegrees = (radians) => (radians * 180) / Math.PI;
// An angle from -180 to 180.
export const toHalfTurn = (degrees) => wrap(degrees + 180, 360) - 180;

// Days since noon UTC on 1 January 2000.
const getDays = (date) => (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (24 * 60 * 60 * 1000);

// From a place on the way of the sun around the sky (longitude and latitude) to { rise (how far around the equator of the sky),
// declination (how far north of it) }. All in degrees.
function toEquator(longitude, latitude) {
  const TILT = 23.439;
  const x = cos(latitude) * cos(longitude);
  const y = cos(TILT) * cos(latitude) * sin(longitude) - sin(TILT) * sin(latitude);
  const z = sin(TILT) * cos(latitude) * sin(longitude) + cos(TILT) * sin(latitude);
  return { rise: toDegrees(Math.atan2(y, x)), declination: toDegrees(Math.asin(z)) };
}

// Where an even sun would be on its way around the sky, and where the real one is.
const getMeanLongitude = (days) => 280.46 + 0.9856474 * days;

function getSunLongitude(days) {
  const anomaly = 357.528 + 0.9856003 * days;
  return getMeanLongitude(days) + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly);
}

// The sun of a moment: { declination (how far north or south of the equator it is, in degrees), early (how many hours it stands
// highest before an even clock says noon) }.
export function getSun(date) {
  const days = getDays(date);
  const { rise, declination } = toEquator(getSunLongitude(days), 0);
  return { declination, early: toHalfTurn(getMeanLongitude(days) - rise) / 15 };
}

// The moon of a moment, the same for the whole Earth:
// - phase: 0 is the new moon, 0.25 the first half moon, 0.5 the full moon, up to 1.
// - behind: how many degrees the Earth turns until the moon stands where the sun was. A full moon is 180 behind.
// - declination: how far north or south of the equator it is, in degrees.
export function getMoon(date) {
  const days = getDays(date);
  const t = days / 36525;
  const longitude =
    218.32 +
    481267.881 * t +
    6.29 * sin(135 + 477198.87 * t) -
    1.27 * sin(259.3 - 413335.36 * t) +
    0.66 * sin(235.7 + 890534.22 * t) +
    0.21 * sin(269.9 + 954397.74 * t) -
    0.19 * sin(357.5 + 35999.05 * t) -
    0.11 * sin(186.5 + 966404.03 * t);
  const latitude =
    5.13 * sin(93.3 + 483202.02 * t) +
    0.28 * sin(228.2 + 960400.89 * t) -
    0.28 * sin(318.3 + 6003.15 * t) -
    0.17 * sin(217.6 - 407332.21 * t);
  const sunLongitude = getSunLongitude(days);
  const moon = toEquator(longitude, latitude);
  return {
    phase: wrap(longitude - sunLongitude, 360) / 360,
    behind: wrap(moon.rise - toEquator(sunLongitude, 0).rise, 360),
    declination: moon.declination,
  };
}

// Where a body stands for somebody at a latitude: { height (over the horizon), azimuth (on the compass: 0 is north, 90 east) }.
// hourAngle: how far the Earth has turned since it stood highest. All in degrees.
export function getPlaceInSky(hourAngle, declination, latitude) {
  const height = Math.asin(
    sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle),
  );
  const azimuth = Math.atan2(
    -cos(declination) * sin(hourAngle),
    sin(declination) * cos(latitude) - cos(declination) * sin(latitude) * cos(hourAngle),
  );
  return { height: toDegrees(height), azimuth: wrap(toDegrees(azimuth), 360) };
}

// Which side of a body looks to another one: the angle from its top, clockwise as we see it. 90 is its right side, 180 its foot.
export function getTurnTo(from, to) {
  const turn = to.azimuth - from.azimuth;
  const angle = Math.atan2(
    cos(to.height) * sin(turn),
    sin(to.height) * cos(from.height) - cos(to.height) * sin(from.height) * cos(turn),
  );
  return wrap(toDegrees(angle), 360);
}
