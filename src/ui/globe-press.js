// A press anywhere on the globe flies to that place: to the town that is meant, else to the land under the pointer, with its
// coordinates as the name. On the open sea nothing happens, because the app has no picture of it. The cities with a point have
// buttons of their own (see globe-city-buttons.js), and a press on one of those comes here too when a town can be meant. When the
// list of towns is slow or does not come, a line at the top says so. A press that turns, stops or zooms the globe flies nowhere,
// and so does one that closes the menu or the search.

import { prepareWhenIdle } from "../core/idle.js";
import { getCoordinatesLabel } from "../place/geocoding.js";
import { roundDegrees } from "../place/place.js";
import { findNearestTown, getKnownCity, loadTowns } from "../place/towns.js";
import {
  getGlobePoint,
  isGlobeChosen,
  isGlobeMoving,
  isGlobeShown,
  isGlobeZooming,
  zoomGlobeTo,
} from "../world/globe/globe.js";
import { hasGraphicsCard } from "../painted/painted-pictures.js";
import { isPaintedGlobeFine } from "../world/globe/painted-globe.js";
import {
  FIRST_LAND,
  getMapIndex,
  getWorldMapCells,
  waitForWorldMap,
} from "../world/globe/world-map.js";
import { pickCity } from "./city-search.js";
import { findMarkAt } from "./globe-city-buttons.js";
import { wasLastPressADrag } from "./globe-drag.js";
import {
  findTownAt,
  getDistanceFrom,
  getPressPoint,
  isRightOn,
  LEAST_TO_VIEWER,
} from "./globe-target.js";
import { isPageZoomed } from "./page-zoom.js";
import { clearMessage, showMessage, showWait } from "./top-message.js";

// A longer press is a hand that holds the globe.
const LONGEST_PRESS_MS = 600;
const CONTROLS = "button, input, a, .glass";
const GLOBE_CHECK_MS = 500;
// A press beside a mark waits so long for the list of towns, and then means the mark.
const MARK_WAIT_MS = 1000;

const menu = document.getElementById("menu");
const citySearch = document.getElementById("city-search");
// The last press: { ms, pointerType, isForOther }.
let press = null;
// Takes the line away that says that the page looks for the place of a press.
let endWait = () => {};

function isOnControl(event) {
  return event.target.closest(CONTROLS) !== null;
}

function isOnCity(event) {
  return event.target.closest(".globe-city") !== null;
}

function startPress(event) {
  endWait();
  press = {
    ms: event.timeStamp,
    pointerType: event.pointerType,
    isForOther: isGlobeMoving() || !menu.hidden || !citySearch.hidden,
  };
  // On its way before the finger is up.
  if (isGlobeShown() && !press.isForOther && (!isOnControl(event) || isOnCity(event))) {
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

function flyToCity(city) {
  zoomGlobeTo(city.latitude, city.longitude, () => pickCity(city));
}

// A press on the button of a city, or on the ring of the shown place. mark: see findMarkAt.
async function openMarkOrTown(mark, point, isLeft) {
  if (isRightOn(mark)) {
    mark.open();
    return;
  }
  const waitOver = new Promise((resolve) => setTimeout(resolve, MARK_WAIT_MS, null));
  const towns = await Promise.race([loadTowns(), waitOver]);
  if (isLeft()) {
    return;
  }
  const town = towns === null ? null : findTownAt(towns, point, mark, press.pointerType);
  if (town === null) {
    mark.open();
  } else {
    flyToCity(getKnownCity(town));
  }
}

async function openTownOrLand(point, isLeft) {
  const groundPoint = getGlobePoint(point);
  if (groundPoint === null || groundPoint.toViewer < LEAST_TO_VIEWER) {
    return;
  }
  endWait = showWait("Looking for the place...");
  const towns = await loadTowns();
  endWait();
  if (isLeft()) {
    return;
  }
  if (towns === null) {
    showMessage("The towns did not load. Try again in a moment.");
    return;
  }
  const town = findTownAt(towns, point, null, press.pointerType);
  if (town !== null) {
    flyToCity(getKnownCity(town));
    return;
  }
  const land = await findLand(groundPoint, findNearestTown(towns, getDistanceFrom(point)));
  if (land !== null && !isLeft()) {
    flyToCity(land);
  }
}

function handleClick(event) {
  // The button of a city handles its name and the keyboard itself (see openCity in globe-city-buttons.js).
  const isCityPress = isOnCity(event) && event.detail > 0 && !wasLastPressADrag();
  if ((!isCityPress && !isFlight(event)) || isGlobeZooming() || !isGlobeChosen()) {
    return;
  }
  // A line at the top is about an older press.
  clearMessage();
  const point = getPressPoint(event);
  const thisPress = press;
  // The visitor can do something else while the list is on its way.
  const isLeft = () => press !== thisPress || !isGlobeShown() || isGlobeZooming();
  const mark = findMarkAt(point);
  if (mark !== null) {
    openMarkOrTown(mark, point, isLeft);
  } else {
    openTownOrLand(point, isLeft);
  }
}

// The list loads once the globe has all its maps (the coarse globe has almost none), so it is there before most first presses.
function prepareTowns() {
  if (isGlobeShown() && (isPaintedGlobeFine() || !hasGraphicsCard())) {
    clearInterval(globeCheck);
    prepareWhenIdle(loadTowns);
  }
}

const globeCheck = setInterval(prepareTowns, GLOBE_CHECK_MS);
// First of all: later the press has stopped the globe and closed the menu.
document.addEventListener("pointerdown", startPress, { capture: true });
document.addEventListener("click", handleClick);
