// Where the globe looks when it opens: over a place from where both the day and its warm edge show, or in the deep night the lights
// of the cities. The open cameras stay in sight.
import { DEGREES, toSpherePoint } from "./sphere.js";
import { getSunPoint } from "./sun.js";

const LATITUDE = 38;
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

export function getFirstView(date) {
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
