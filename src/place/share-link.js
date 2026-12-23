// The link that opens the page on the place that shows, like ?city=Paris&near=33.66,-95.56, and the way back from it to the
// place. A name alone is not enough: there are many cities called Paris. The own place is never in a link.

import { isOnEarth } from "../core/checks.js";
import { findCities, getCoordinatesLabel } from "./geocoding.js";

const MOST_CITIES = 10;
// The city of a link is at most this far from its coordinates, in degrees. The sources of the cities differ by a few km.
const NEAR_DEGREES = 0.3;

// page: the address of the page. The picked hour, season and weather are not in the link, so it shows now.
export function getShareLink({ city, latitude, longitude, isSearchedCity }, page) {
  const link = new URL(page.pathname, page.origin);
  if (isSearchedCity && city !== null) {
    link.search = new URLSearchParams({ city: city.name });
    // As it is: a comma needs no code in an address.
    link.search += `&near=${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  }
  return link.href;
}

// "33.66,-95.56" as { latitude, longitude }, or null when it is no point of the Earth.
function readPoint(near) {
  const parts = (near ?? "").split(",");
  if (parts.length !== 2 || parts.some((part) => part.trim() === "")) {
    return null;
  }
  const [latitude, longitude] = parts.map(Number);
  return isOnEarth(latitude, longitude) ? { latitude, longitude } : null;
}

function getDistance(city, { latitude, longitude }) {
  const east = (city.longitude - longitude) * Math.cos((latitude * Math.PI) / 180);
  return Math.hypot(city.latitude - latitude, east);
}

// The place of a link, or null when there is none. name: the value of ?city=, near: the one of ?near=, or null. When no city of
// that name is there, it is the land at that point, with its coordinates as the name.
export async function findLinkPlace(name, near) {
  const point = readPoint(near);
  const isLand = point !== null && name === getCoordinatesLabel(point.latitude, point.longitude);
  const cities = isLand ? [] : await findCities(name, MOST_CITIES);
  if (point === null) {
    return cities[0] ?? null;
  }
  const [nearest] = cities.sort((a, b) => getDistance(a, point) - getDistance(b, point));
  if (nearest !== undefined && getDistance(nearest, point) <= NEAR_DEGREES) {
    return nearest;
  }
  const label = getCoordinatesLabel(point.latitude, point.longitude);
  return { ...point, name: label, population: 0, hasGuessedZone: true };
}
