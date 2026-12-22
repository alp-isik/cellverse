// Which scenes of the world are painted, and with which view: the lake park, the fjord, the forest, the beach, the
// harbour, the mountain valley, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the
// high dry land, the tundra, or the views of a city that has its own (see cities/cities.js). The scene (a key of SCENES in world/scenes/scene-table.js) gives the season, and the land and the climate
// of the place give the view. The other scenes are drawn in code.
// ?painted=off in the address shows the drawn ones, like when the art of a view does not load.

import { getTestValue } from "../core/test-values.js";
import {
  hasCoolSummerAt,
  hasHighLandAt,
  hasLeafyForestAt,
  hasOliveLandAt,
  hasSavannaAt,
  hasSteppeAt,
  hasTundraAt,
} from "../place/climate.js";
import { getLandAt, getWaterKind } from "../place/land.js";
import { getCurrentHour, getPageTime } from "../core/time.js";
import { place } from "../place/place.js";
import { isBigCity } from "../world/city/skyline.js";
import { DESERT_SCENE_OF_SEASON, isInRiceHills } from "../world/season.js";
import { getPlaceSunTimes } from "../world/sky/sun.js";
import { getShownWeatherKind, getTestWeatherKind } from "../world/weather/weather.js";
import { CITIES, getCityAt } from "./cities/cities.js";
import { makeViewKeeper } from "./cities/city-rule.js";
import { hasGraphicsCard, isPaintedReady } from "./painted-pictures.js";
import { beach } from "./views/beach/view.js";
import { desert } from "./views/desert/view.js";
import { fjord } from "./views/fjord/view.js";
import { forest } from "./views/forest/view.js";
import { harbour } from "./views/harbour/view.js";
import { highland } from "./views/highland/view.js";
import { hills } from "./views/hills/view.js";
import { lake } from "./views/lake/view.js";
import { rainforest } from "./views/rainforest/view.js";
import { rice } from "./views/rice/view.js";
import { savanna } from "./views/savanna/view.js";
import { sky } from "./views/sky/view.js";
import { steppe } from "./views/steppe/view.js";
import { tundra } from "./views/tundra/view.js";
import { valley } from "./views/valley/view.js";

// The views of the cities, by their names.
const CITY_VIEWS = Object.fromEntries(
  CITIES.flatMap(({ views }) => views.map(({ view }) => [view.id, view])),
);
const VIEWS = {
  ...CITY_VIEWS,
  lake,
  fjord,
  forest,
  beach,
  harbour,
  valley,
  savanna,
  rice,
  hills,
  rainforest,
  desert,
  steppe,
  highland,
  tundra,
  // Only with ?view=sky for now: for the places that have no true painting.
  sky,
};

// The time of the year in each painted scene (see season-stage.js). "summer" is the scene by the sea.
const SEASONS = {
  spring: "spring",
  summer: "summer",
  summerLake: "summer",
  autumn: "autumn",
  winter: "winter",
  mildWinter: "mildWinter",
  dryHills: "summer",
  rainforest: "summer",
  desertSpring: "spring",
  desert: "summer",
  desertAutumn: "autumn",
  desertWinter: "winter",
  // The harbour of a big warm city.
  harbour: "summer",
};
// The land is this steep where a fjord can be: the highest minus the lowest point within about 9 km, in meters. Bergen
// has 610, and Oslo, with its soft hills, 420.
const FJORD_RELIEF_M = 500;
// And this steep where high mountains stand around a place, like Zermatt (2540) or Banff (1240).
const VALLEY_RELIEF_M = 1000;
// A town by the sea with so many people has a harbour.
const HARBOUR_PEOPLE = 10000;

// These scenes have no other painted view, so without the graphics card their drawn ones show.
const DESERTS = Object.values(DESERT_SCENE_OF_SEASON);
const ONLY_WHOLE = ["harbour", "dryHills", "rainforest", ...DESERTS];

function isSteepCoast(land, waterKind) {
  return (
    land !== null &&
    waterKind === "sea" &&
    land.reliefM >= FJORD_RELIEF_M &&
    hasCoolSummerAt(place.latitude, place.longitude)
  );
}

// High mountains with green slopes, and no lake or sea between them.
function isMountainValley(land, waterKind) {
  return (
    land !== null &&
    (waterKind === "none" || waterKind === "river") &&
    land.reliefM >= VALLEY_RELIEF_M &&
    (hasCoolSummerAt(place.latitude, place.longitude) ||
      hasLeafyForestAt(place.latitude, place.longitude))
  );
}

function isHarbourTown(city) {
  return (city?.population ?? 0) >= HARBOUR_PEOPLE;
}

const MS_PER_HOUR = 3600 * 1000;
const keepCityView = makeViewKeeper(isPaintedReady);

// The view of a city that has paintings of its own, by the light and the weather of now (see cities/city-rule.js).
function pickCityView({ name, views }) {
  const now = getPageTime();
  return keepCityView(
    { views, key: name },
    {
      hours: now.getTime() / MS_PER_HOUR,
      hour: getCurrentHour(now),
      sunTimes: getPlaceSunTimes(now),
      weather: getShownWeatherKind(),
      isPicked: getTestWeatherKind() !== null,
    },
  );
}

// The view of a scene at the shown place, or null for a drawn one. A city with paintings of its own shows them in every
// season. A small place shows the land it really has, in every
// season. A big city keeps the lake park, because that one has a skyline, and goes to the sea in summer. The savanna has
// a skyline too, on its horizon. The rice steps have none, but no spruces grow in Kandy or Chiang Mai. A town by the sea
// shows its harbour, and in summer the beach. Where olive trees grow, the dry hills take the place of the lake park, also
// in a big city: they have a skyline. The steppe has one too. It comes before the hills, because its cold winter kills
// olive trees. The high dry land comes before all of them, also by a lake, because it has one: Puno lies at Lake
// Titicaca. The tundra comes before everything: no other view has its ice.
function pickView(sceneName) {
  const isCity = isBigCity(place.city);
  const land = getLandAt(place.latitude, place.longitude);
  const waterKind = getWaterKind(land, isCity);
  const isSeaScene = sceneName === "summer";
  // A view that is one whole painting needs the graphics card.
  if (!hasGraphicsCard()) {
    return isSeaScene || ONLY_WHOLE.includes(sceneName) ? null : lake;
  }
  const city = getCityAt(place);
  if (city !== null) {
    return pickCityView(city);
  }
  if (hasTundraAt(place.latitude, place.longitude)) {
    return tundra;
  }
  if (hasHighLandAt(place.latitude, place.longitude)) {
    return highland;
  }
  if (sceneName === "harbour") {
    return harbour;
  }
  if (sceneName === "dryHills") {
    return hills;
  }
  if (sceneName === "rainforest") {
    return rainforest;
  }
  if (DESERTS.includes(sceneName)) {
    return desert;
  }
  if (isSeaScene || (waterKind === "sea" && !isCity)) {
    if (isSteepCoast(land, waterKind)) {
      return fjord;
    }
    return !isSeaScene && isHarbourTown(place.city) ? harbour : beach;
  }
  if (waterKind !== "sea" && hasSavannaAt(place.latitude, place.longitude)) {
    return savanna;
  }
  if (waterKind !== "sea" && isInRiceHills()) {
    return rice;
  }
  const isValley = !isCity && isMountainValley(land, waterKind);
  if (waterKind !== "lake" && !isValley && hasSteppeAt(place.latitude, place.longitude)) {
    return steppe;
  }
  if (waterKind !== "lake" && hasOliveLandAt(place.latitude, place.longitude)) {
    return hills;
  }
  if (isValley) {
    return valley;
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
