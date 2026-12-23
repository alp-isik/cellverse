// A press anywhere on the globe flies to that place: to the town that is meant, else to the land under the pointer, with its
// coordinates as the name. On the open sea nothing happens, because the app has no picture of it. The cities with a point have
// buttons of their own (see globe-city-buttons.js). A press that turns, stops or zooms the globe flies nowhere, and so does one
// that closes the menu or the search.

import { getCoordinatesLabel } from "../place/geocoding.js";
import { roundDegrees } from "../place/place.js";
import { findMeantTown, findNearestTown, getKnownCity, loadTowns } from "../place/towns.js";
import {
  getGlobePoint,
  getGlobeSpot,
  isGlobeMoving,
  isGlobeShown,
  isGlobeZooming,
  zoomGlobeTo,
} from "../world/globe/globe.js";
import {
  FIRST_LAND,
  getMapIndex,
  getWorldMapCells,
  waitForWorldMap,
} from "../world/globe/world-map.js";
import { pickCity } from "./city-search.js";
import { wasLastPressADrag } from "./globe-drag.js";
import { isPageZoomed } from "./page-zoom.js";

// So close to the pointer, in CSS pixels, a town counts as meant. A finger hides more than a mouse arrow.
const REACH = { mouse: 10, pen: 10, touch: 16 };
// Near the edge of the ball a pixel is a wide strip of land. 1 in the middle, 0 at the edge.
const LEAST_TO_VIEWER = 0.15;
// A longer press is a hand that holds the globe.
const LONGEST_PRESS_MS = 600;
const CONTROLS = "button, input, a, .glass";

const menu = document.getElementById("menu");
const citySearch = document.getElementById("city-search");
// The last press: { ms, reach, isForOther }.
let press = null;

function isOnControl(event) {
  return event.target.closest(CONTROLS) !== null;
}

function startPress(event) {
  press = {
    ms: event.timeStamp,
    reach: REACH[event.pointerType] ?? REACH.mouse,
    isForOther: isGlobeMoving() || !menu.hidden || !citySearch.hidden,
  };
  // On its way before the finger is up.
  if (isGlobeShown() && !press.isForOther && !isOnControl(event)) {
    loadTowns();
  }
}

function isFlight(event) {
  return (
    press !== null &&
    !press.isForOther &&
    event.timeStamp - press.ms <= LONGEST_PRESS_MS &&
    isGlobeShown() &&
    !isGlobeZooming() &&
    !wasLastPressADrag() &&
    !isPageZoomed() &&
    !isOnControl(event)
  );
}

// The land at a point, as a city with no people, or null for the sea and the lakes.
async function findLand({ latitude, longitude }, nearestTown) {
  await waitForWorldMap();
  const cells = getWorldMapCells();
  if (cells === null || cells[getMapIndex(latitude, longitude)] < FIRST_LAND) {
    return null;
  }
  const [north, east] = [latitude, longitude].map(roundDegrees);
  return {
    name: getCoordinatesLabel(north, east),
    latitude: north,
    longitude: east,
    timezone: nearestTown.timezone,
    population: 0,
    hasGuessedZone: true,
  };
}

async function findPlace(point, { x, y }, reach) {
  const towns = await loadTowns();
  if (towns === null) {
    return null;
  }
  const getDistance = ({ latitude, longitude }) => {
    const spot = getGlobeSpot(latitude, longitude);
    return spot.toViewer < LEAST_TO_VIEWER ? Infinity : Math.hypot(spot.x - x, spot.y - y);
  };
  const town = findMeantTown(towns, getDistance, reach);
  return town === null ? findLand(point, findNearestTown(towns, getDistance)) : getKnownCity(town);
}

async function handleClick(event) {
  if (!isFlight(event)) {
    return;
  }
  const point = getGlobePoint({ x: event.clientX, y: event.clientY });
  if (point === null || point.toViewer < LEAST_TO_VIEWER) {
    return;
  }
  const thisPress = press;
  const city = await findPlace(point, { x: event.clientX, y: event.clientY }, press.reach);
  // The visitor did something else while the list was on its way.
  if (city === null || press !== thisPress || !isGlobeShown() || isGlobeZooming()) {
    return;
  }
  zoomGlobeTo(city.latitude, city.longitude, () => pickCity(city));
}

// First of all: later the press has stopped the globe and closed the menu.
document.addEventListener("pointerdown", startPress, { capture: true });
document.addEventListener("click", handleClick);
