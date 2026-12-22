// Where the sun and the moon really are, for the tests: formulas that share nothing with the app. The sun: the low
// precision formulas of the Astronomical Almanac (good to 0.01 degrees). The moon: the largest terms of Meeus,
// Astronomical Algorithms, chapter 47 (good to about 0.1 degrees). tests/world-almanac.test.js checks them against the
// U.S. Naval Observatory first.

const RAD = Math.PI / 180;
const sin = (degrees) => Math.sin(degrees * RAD);
const cos = (degrees) => Math.cos(degrees * RAD);
const wrap360 = (degrees) => ((degrees % 360) + 360) % 360;

const getDays = (date) => date.getTime() / 86400000 + 2440587.5 - 2451545;

// Longitude and latitude on the path of the sun, to { rightAscension, declination }, in degrees.
function toEquator(longitude, latitude, days) {
  const tilt = 23.439 - 0.0000004 * days;
  const x = cos(latitude) * cos(longitude);
  const y = cos(tilt) * cos(latitude) * sin(longitude) - sin(tilt) * sin(latitude);
  const z = sin(tilt) * cos(latitude) * sin(longitude) + cos(tilt) * sin(latitude);
  return { rightAscension: wrap360(Math.atan2(y, x) / RAD), declination: Math.asin(z) / RAD };
}

function getSunLongitude(days) {
  const mean = 280.46 + 0.9856474 * days;
  const anomaly = 357.528 + 0.9856003 * days;
  return wrap360(mean + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly));
}

// [factor of D, M, M', F, longitude in 1e-6 degrees]
// prettier-ignore
const LONGITUDE_TERMS = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116],
  [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758],
  [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
  [0, 0, 1, -2, 10980],
];
// prettier-ignore
const LATITUDE_TERMS = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822],
];

function getMoonEcliptic(days) {
  const t = days / 36525;
  const mean = 218.3164477 + 481267.88123421 * t;
  const D = 297.8501921 + 445267.1114034 * t;
  const M = 357.5291092 + 35999.0502909 * t;
  const Mm = 134.9633964 + 477198.8675055 * t;
  const F = 93.272095 + 483202.0175233 * t;
  const sum = (terms) =>
    terms.reduce(
      (all, [d, m, mm, f, size]) => all + size * sin(d * D + m * M + mm * Mm + f * F),
      0,
    ) / 1e6;
  return { longitude: wrap360(mean + sum(LONGITUDE_TERMS)), latitude: sum(LATITUDE_TERMS) };
}

// Height over the horizon and direction (0 is north, 90 east) of a body in the sky, in degrees, with no air.
function toSky({ rightAscension, declination }, days, latitude, longitude) {
  const siderealTime = 280.46061837 + 360.98564736629 * days + longitude;
  const hourAngle = siderealTime - rightAscension;
  const height =
    Math.asin(
      sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle),
    ) / RAD;
  const azimuth =
    Math.atan2(
      -cos(declination) * sin(hourAngle),
      sin(declination) * cos(latitude) - cos(declination) * sin(latitude) * cos(hourAngle),
    ) / RAD;
  return { height, azimuth: wrap360(azimuth) };
}

export function getSunAt(date, latitude, longitude) {
  const days = getDays(date);
  const equator = toEquator(getSunLongitude(days), 0, days);
  return { ...toSky(equator, days, latitude, longitude), declination: equator.declination };
}

// The height counts from where the watcher stands: the moon is so close that it looks up to 1 degree lower than from the
// middle of the Earth. phase: 0 is new, 0.25 the first quarter, 0.5 full. lit: the lit share from 0 to 1. tilt: how far the
// middle of its lit side is turned from the top of the disc, clockwise as we see it: 90 is lit on the right, 180 below.
export function getMoonAt(date, latitude, longitude) {
  const days = getDays(date);
  const moon = getMoonEcliptic(days);
  const sunLongitude = getSunLongitude(days);
  const equator = toEquator(moon.longitude, moon.latitude, days);
  const { height, azimuth } = toSky(equator, days, latitude, longitude);
  const phase = wrap360(moon.longitude - sunLongitude) / 360;
  const apart = Math.acos(cos(moon.latitude) * cos(moon.longitude - sunLongitude));
  const sun = getSunAt(date, latitude, longitude);
  const turn = sun.azimuth - azimuth;
  const tilt =
    Math.atan2(
      cos(sun.height) * sin(turn),
      sin(sun.height) * cos(height) - cos(sun.height) * sin(height) * cos(turn),
    ) / RAD;
  return {
    height: height - 0.95 * cos(height),
    azimuth,
    phase,
    lit: (1 - Math.cos(apart)) / 2,
    tilt: wrap360(tilt),
  };
}

export const SUN_EDGE = -0.833;
// The upper edge of the moon, with the air that bends its light.
export const MOON_EDGE = -0.83;

// The moments of a day when a body goes over a height: [{ time, isRising }]. getHeight: from a date to degrees.
export function findCrossings(getHeight, start, edge, hours = 24) {
  const found = [];
  const step = 4 * 60000;
  for (let at = start.getTime(); at < start.getTime() + hours * 3600000; at += step) {
    let [from, to] = [at, at + step];
    const before = getHeight(new Date(from)) - edge;
    const after = getHeight(new Date(to)) - edge;
    if (before < 0 === after < 0) {
      continue;
    }
    for (let i = 0; i < 16; i++) {
      const middle = (from + to) / 2;
      if (getHeight(new Date(middle)) - edge < 0 === before < 0) {
        from = middle;
      } else {
        to = middle;
      }
    }
    found.push({ time: new Date(to), isRising: after > 0 });
  }
  return found;
}
