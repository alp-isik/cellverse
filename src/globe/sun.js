// Where the sun stands above the Earth at a moment: the point that has it straight overhead.
// The short formulas of the Astronomical Almanac, right to about 0.01 degrees until 2050.
import { DEGREES, toHalfTurn } from "./sphere.js";

const J2000_NOON = Date.UTC(2000, 0, 1, 12);
const MS_PER_DAY = 86400000;

const getDays = (date) => (date.getTime() - J2000_NOON) / MS_PER_DAY;

// How far the Earth has turned under the stars, in degrees: the star at this angle of the sky stands over Greenwich.
export function getStarTurn(date) {
  return (280.46061837 + 360.98564736629 * getDays(date)) % 360;
}

// Returns { latitude, longitude } in degrees, north and east positive.
export function getSunPoint(date) {
  const days = getDays(date);
  const meanLongitude = 280.46 + 0.9856474 * days;
  const anomaly = (357.528 + 0.9856003 * days) * DEGREES;
  const longitude =
    (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * DEGREES;
  const tilt = (23.439 - 0.0000004 * days) * DEGREES;

  const rightAscension =
    Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / DEGREES;
  return {
    latitude: Math.asin(Math.sin(tilt) * Math.sin(longitude)) / DEGREES,
    longitude: toHalfTurn(rightAscension - getStarTurn(date)),
  };
}

// How high the sun stands over a place, in degrees, and below 0 under the horizon.
export function getSunHeight(date, { latitude, longitude }) {
  const sun = getSunPoint(date);
  const [north, sunNorth] = [latitude * DEGREES, sun.latitude * DEGREES];
  const apart = (longitude - sun.longitude) * DEGREES;
  const height =
    Math.sin(north) * Math.sin(sunNorth) + Math.cos(north) * Math.cos(sunNorth) * Math.cos(apart);
  return Math.asin(height) / DEGREES;
}
