// Where the globe looks when it opens: over a place from where both the day and its warm edge show, or in the deep night the lights
// of the cities. The open cameras stay in sight. The address can ask for another view: ?view=night, or ?view=61,25,2 for a latitude,
// a longitude and a distance.
import { DEGREES, toSpherePoint } from "./sphere.js";
import { getSunPoint } from "./sun.js";

const LATITUDE = 38;
// Here the most cities lie.
const NIGHT_LATITUDE = 25;
// So far to the west and the east the cameras of Finland stand well on the globe.
const WEST = -20;
const EAST = 70;
const STEP = 5;
// So far from the sun, most of the globe is lit, and the evening or the morning lies on one side.
const BEST_FROM_SUN = 60;

function getDegreesFromSun(sun, longitude) {
  const [ax, ay, az] = toSpherePoint(LATITUDE, longitude);
  const [bx, by, bz] = toSpherePoint(sun.latitude, sun.longitude);
  return Math.acos(ax * bx + ay * by + az * bz) / DEGREES;
}

function getNicestView(date) {
  const sun = getSunPoint(date);
  let best = { longitude: WEST, miss: Infinity };
  for (let longitude = WEST; longitude <= EAST; longitude += STEP) {
    const miss = Math.abs(getDegreesFromSun(sun, longitude) - BEST_FROM_SUN);
    if (miss < best.miss) {
      best = { longitude, miss };
    }
  }
  return { latitude: LATITUDE, longitude: best.longitude };
}

function getNightView(date) {
  const sun = getSunPoint(date);
  return { latitude: NIGHT_LATITUDE, longitude: sun.longitude + 180 };
}

// search: the part of the address after the "?".
export function getFirstView(date, search = "") {
  const wanted = new URLSearchParams(search).get("view") ?? "";
  if (wanted === "night") {
    return getNightView(date);
  }
  const [latitude, longitude, distance] = wanted.split(",").map(Number);
  if (distance > 0) {
    return { latitude, longitude, distance };
  }
  return getNicestView(date);
}
