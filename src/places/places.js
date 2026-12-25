// The places that the globe can name, the most important first (see tools/build-cities.js).
import { findNearest, toPoints } from "../globe/sphere.js";

// Within so many km a place gets its own name, and further away "Near" it.
const IN_KM = 25;
const NEAR_KM = 250;

export function createPlaces({ zones, places }) {
  const all = places.map(([name, latitude, longitude, zone]) => ({
    name,
    latitude,
    longitude,
    zone: zones[zone],
  }));
  const points = toPoints(all);
  return {
    all,
    points,
    findNearest(at) {
      const { index, km } = findNearest(points, at);
      return { place: all[index], km };
    },
  };
}

// "Oslo", "Near Oslo" or "1,900 km from Honolulu".
export function describeWay({ name }, km) {
  if (km <= IN_KM) {
    return name;
  }
  if (km <= NEAR_KM) {
    return `Near ${name}`;
  }
  return `${(Math.round(km / 100) * 100).toLocaleString("en")} km from ${name}`;
}

export async function loadPlaces() {
  const { default: list } = await import("./cities.json");
  return createPlaces(list);
}
