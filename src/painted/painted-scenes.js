// Which scenes of the world are painted, and with which view: the lake park, the fjord, the forest or the beach. The
// scene (a key of SCENES in world/scenes/scene-table.js) gives the season, and the land and the climate of the place
// give the view. The other scenes are drawn in code.
// ?painted=off in the address shows the drawn ones, like when the art of a view does not load.

import { getTestValue } from "../core/test-values.js";
import { hasCoolSummerAt, hasLeafyForestAt } from "../place/climate.js";
import { getLandAt, getWaterKind } from "../place/land.js";
import { place } from "../place/place.js";
import { isBigCity } from "../world/city/skyline.js";
import { hasGraphicsCard } from "./painted-pictures.js";
import { beach } from "./views/beach/view.js";
import { fjord } from "./views/fjord/view.js";
import { forest } from "./views/forest/view.js";
import { lake } from "./views/lake/view.js";

const VIEWS = { lake, fjord, forest, beach };

// The time of the year in each painted scene (see season-stage.js). "summer" is the scene by the sea.
const SEASONS = {
  spring: "spring",
  summer: "summer",
  summerLake: "summer",
  autumn: "autumn",
  winter: "winter",
  mildWinter: "mildWinter",
};
// The land is this steep where a fjord can be: the highest minus the lowest point within about 9 km, in meters. Bergen
// has 610, and Oslo, with its soft hills, 420.
const FJORD_RELIEF_M = 500;

function isSteepCoast(land, waterKind) {
  return (
    land !== null &&
    waterKind === "sea" &&
    land.reliefM >= FJORD_RELIEF_M &&
    hasCoolSummerAt(place.latitude, place.longitude)
  );
}

// The view of a scene at the shown place, or null for a drawn one. A small place shows the land it really has, in every
// season. A big city keeps the lake park, because only that one has a skyline, and goes to the sea in summer.
function pickView(sceneName) {
  const isCity = isBigCity(place.city);
  const land = getLandAt(place.latitude, place.longitude);
  const waterKind = getWaterKind(land, isCity);
  const isSeaScene = sceneName === "summer";
  // A view that is one whole painting needs the graphics card.
  if (!hasGraphicsCard()) {
    return isSeaScene ? null : lake;
  }
  if (isSeaScene || (waterKind === "sea" && !isCity)) {
    return isSteepCoast(land, waterKind) ? fjord : beach;
  }
  if (waterKind === "none" && !isCity && hasLeafyForestAt(place.latitude, place.longitude)) {
    return forest;
  }
  return lake;
}

// The painted scene with this name: { view, season }, or null when it is drawn. sceneName may be null.
// ?view=fjord in the address shows that view at every place.
export function getPaintedScene(sceneName) {
  if (getTestValue("painted") === "off" || !Object.hasOwn(SEASONS, sceneName ?? "")) {
    return null;
  }
  const testView = getTestValue("view") ?? "";
  const view = Object.hasOwn(VIEWS, testView) ? VIEWS[testView] : pickView(sceneName);
  return view === null ? null : { view, season: SEASONS[sceneName] };
}

export function isPaintedScene(sceneName) {
  if (getPaintedScene(sceneName) === null) {
    return false;
  }
  return true;
}
