// Where and in which nights the northern and southern lights show. They hang in a ring around the magnetic poles, not around
// the poles of the globe: so they are over Reykjavik each clear night, and not over Moscow.

import { pseudoRandom } from "../../core/math.js";

// The magnetic pole of the north (IGRF-14 for 2025). The one of the south is on the other side of the Earth.
export const MAGNETIC_POLE = { latitude: 80.8, longitude: -72.8 };
// The edge of the ring in magnetic degrees, on a quiet night and in a strong storm (NOAA, "Tips on viewing the aurora").
const QUIET_EDGE = 66;
const STORM_EDGE = 56;
// From so many degrees outside the ring they still stand over the horizon.
const SEEN_FROM = 4;
// Most nights are quiet: a random number to this power is how strong the storm of a night is.
const QUIETNESS = 4;

const MS_PER_HOUR = 60 * 60 * 1000;
const RADIANS = Math.PI / 180;

export function getMagneticLatitude(latitude, longitude) {
  const own = latitude * RADIANS;
  const pole = MAGNETIC_POLE.latitude * RADIANS;
  const between = (longitude - MAGNETIC_POLE.longitude) * RADIANS;
  const up = Math.sin(own) * Math.sin(pole) + Math.cos(own) * Math.cos(pole) * Math.cos(between);
  return Math.asin(up) / RADIANS;
}

// True for a place that sees them in some nights, like Oslo.
export function isAuroraPlace(latitude, longitude) {
  return Math.abs(getMagneticLatitude(latitude, longitude)) >= STORM_EDGE;
}

// Counted from noon to noon at the place, so a night stays one night.
function getNightHours(date, longitude) {
  return date.getTime() / MS_PER_HOUR + longitude / 15 - 12;
}

// How strong the storm of this night is, from 0 to 1. In the last 2 hours before noon it goes over into the next one.
export function getStorm(date, longitude) {
  const nights = getNightHours(date, longitude) / 24;
  const night = Math.floor(nights);
  const next = Math.max(0, (nights - night - 22 / 24) * 12);
  const [now, later] = [night, night + 1].map((n) => pseudoRandom(n, 17) ** QUIETNESS);
  return now + (later - now) * next;
}

// How strong they are at a place and a moment, from 0 to 1, when the night is dark and clear. They are strong in one night
// and away in the next, and they come and go within a night.
export function getAuroraStrength(date, { latitude, longitude }) {
  if (!isAuroraPlace(latitude, longitude)) {
    return 0;
  }
  const hours = getNightHours(date, longitude);
  const night = Math.floor(hours / 24);
  const storm = getStorm(date, longitude);
  const edge = QUIET_EDGE - (QUIET_EDGE - STORM_EDGE) * storm;
  const inside = Math.abs(getMagneticLatitude(latitude, longitude)) - edge;
  const wave = Math.sin((hours % 24) * 3.3 + night) * Math.sin((hours % 24) * 1.9 + 2 * night);
  const share = Math.min(1, Math.max(0, (inside + SEEN_FROM) / SEEN_FROM));
  return share * (0.72 + 0.28 * wave);
}
