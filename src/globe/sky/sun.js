// Where the sun stands above the Earth at a moment: the point that has it straight overhead.
// The short formulas of the Astronomical Almanac, right to about 0.01 degrees until 2050.
import { DEGREES, toHalfTurn } from "../sphere.js";

const J2000_NOON = Date.UTC(2000, 0, 1, 12);
const MS_PER_DAY = 86400000;

export const getDays = (date) => (date.getTime() - J2000_NOON) / MS_PER_DAY;

// How far the Earth has turned under the stars, in degrees: the star at this angle of the sky stands over Greenwich.
export function getStarTurn(date) {
  return (280.46061837 + 360.98564736629 * getDays(date)) % 360;
}

// The point of the Earth under something in the sky. along: degrees on the yearly path of the sun, from where it stands in spring.
// above: degrees north of that path. Returns { latitude, longitude } in degrees, north and east positive.
export function getPointUnder(date, along, above) {
  const tilt = (23.439 - 0.0000004 * getDays(date)) * DEGREES;
  const [a, b] = [along * DEGREES, above * DEGREES];
  const x = Math.cos(b) * Math.cos(a);
  const y = Math.cos(b) * Math.sin(a) * Math.cos(tilt) - Math.sin(b) * Math.sin(tilt);
  const north = Math.cos(b) * Math.sin(a) * Math.sin(tilt) + Math.sin(b) * Math.cos(tilt);
  return {
    latitude: Math.asin(north) / DEGREES,
    longitude: toHalfTurn(Math.atan2(y, x) / DEGREES - getStarTurn(date)),
  };
}

export function getSunPoint(date) {
  const days = getDays(date);
  const meanLongitude = 280.46 + 0.9856474 * days;
  const anomaly = (357.528 + 0.9856003 * days) * DEGREES;
  const along = meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly);
  return getPointUnder(date, along, 0);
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
