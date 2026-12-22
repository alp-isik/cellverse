// Where the sun, the moon and the stars stand around the globe, as directions in the view: x is right, y is up and z
// comes toward the viewer, each from -1 to 1.

import { toRadians, wrap } from "../../core/math.js";
import { wrapLongitude } from "./globe-math.js";

// How far the axis of the Earth leans.
const TILT = toRadians(23.44);
// The day of the year when the sun crosses the equator on its way north.
const SPRING_DAY = 79.6;
const DAYS_PER_YEAR = 365.25;
const DEGREES = 180 / Math.PI;

// The direction from the middle of the Earth to a point of it, seen from the middle of the view.
export function getDirection(latitude, longitude, { centerLatitude, centerLongitude }) {
  const lat = toRadians(latitude);
  const lon = toRadians(longitude - centerLongitude);
  const center = toRadians(centerLatitude);
  const ahead = Math.cos(lat) * Math.cos(lon);
  return [
    Math.cos(lat) * Math.sin(lon),
    Math.sin(lat) * Math.cos(center) - ahead * Math.sin(center),
    Math.sin(lat) * Math.sin(center) + ahead * Math.cos(center),
  ];
}

// How far the sun has come on its way around the stars, in radians: 0 in spring, a quarter in summer.
export function getSunWay(dayOfYear) {
  return (wrap(dayOfYear - SPRING_DAY, DAYS_PER_YEAR) / DAYS_PER_YEAR) * 2 * Math.PI;
}

// The place on that way as { rise (how far around the equator, in radians), latitude (in degrees) }.
function getPlaceOnWay(way) {
  return {
    rise: Math.atan2(Math.sin(way) * Math.cos(TILT), Math.cos(way)),
    latitude: Math.asin(Math.sin(way) * Math.sin(TILT)) * DEGREES,
  };
}

// The point of the Earth under the moon. The moon runs nearly the same way as the sun, and its phase says how far it is
// ahead: 0.5, a full moon, stands opposite the sun.
export function getMoonPoint(sunPoint, phase, dayOfYear) {
  const sunWay = getSunWay(dayOfYear);
  const sun = getPlaceOnWay(sunWay);
  const moon = getPlaceOnWay(sunWay + phase * 2 * Math.PI);
  return {
    latitude: moon.latitude,
    longitude: wrapLongitude(sunPoint.longitude + (moon.rise - sun.rise) * DEGREES),
  };
}

// How far the stars are turned against the longitudes of the Earth, in radians: a star at this angle of the sky stands
// over longitude 0.
export function getStarTurn(sunPoint, dayOfYear) {
  return getPlaceOnWay(getSunWay(dayOfYear)).rise - toRadians(sunPoint.longitude);
}
