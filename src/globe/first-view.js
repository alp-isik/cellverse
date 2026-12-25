// Where the globe looks when it opens: the sun stands to one side, so the line between day and night always lies in view, and it leans
// with the season. The address can ask for another view: ?view=night, or ?view=61,25,2 for a latitude, a longitude and a distance.
import { toHalfTurn } from "./sphere.js";
import { getSunPoint } from "./sky/sun.js";

const LATITUDE = 20;
const FROM_SUN = 45;
// Of the two sides, the one nearer to Europe, where most of the cameras stand.
const EUROPE = 15;
// Here the most cities lie.
const NIGHT_LATITUDE = 25;

function getDayView(date) {
  const sun = getSunPoint(date);
  const getWay = (longitude) => Math.abs(toHalfTurn(longitude - EUROPE));
  const [west, east] = [sun.longitude - FROM_SUN, sun.longitude + FROM_SUN];
  return { latitude: LATITUDE, longitude: getWay(west) < getWay(east) ? west : east };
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
  return getDayView(date);
}
