// Which scenes of the world are painted, and with which view: the lake park, the fjord, the forest, the beach, the
// harbour, the mountain valley, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the
// high dry land, the tundra, the views of a city that has its own (see cities/cities.js), or only the sky, where none of
// them is true (see true-land.js). The scene (a key of SCENES in world/scenes/scene-table.js) gives the season, and the
// land and the climate of the place give the view. The other scenes are drawn in code.
// ?painted=off in the address shows the drawn ones, like when the art of a view does not load.

import { prepareWhenIdle } from "../core/idle.js";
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
import { hasGraphicsCard, isPaintedLoaded, isPaintedReady } from "./painted-pictures.js";
import { beach } from "./views/beach/view.js";
import { isLandThere } from "./true-land.js";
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
  // For the places that have no true painting (see true-land.js).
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

const SEA_SCENE = "summer";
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

// The city that shows, with the view that shows of it, and the one that the visitor chose (null: the rule picks). A choice ends
// with the city.
let cityNow = { city: null, view: null, chosen: null };

const MS_PER_HOUR = 3600 * 1000;
const keepCityView = makeViewKeeper(isPaintedReady);

// The view of a city that has paintings of its own, by the light and the weather of now (see cities/city-rule.js).
function pickCityView({ name, views }) {
  const now = getPageTime();
  return keepCityView(
    { views, key: name, chosen: cityNow.chosen },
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
  const city = hasGraphicsCard() ? getCityAt(place) : null;
  if (city !== cityNow.city) {
    cityNow = { city, view: null, chosen: null };
  }
  // A view that is one whole painting needs the graphics card.
  if (!hasGraphicsCard()) {
    return sceneName === SEA_SCENE || ONLY_WHOLE.includes(sceneName) ? null : lake;
  }
  if (city !== null) {
    cityNow.view = pickCityView(city);
    return cityNow.view;
  }
  const view = pickLandView(sceneName, { land, waterKind, isCity });
  // Where its land is not there, only the sky is true.
  return isLandThere(view.id, place, { land, waterKind, isCity }) ? view : sky;
}

// The painting that comes nearest to the land of the place.
function pickLandView(sceneName, { land, waterKind, isCity }) {
  const isSeaScene = sceneName === SEA_SCENE;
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

// The line over the name of the place in the title (see ui/scene-name.js). A landscape that is no real spot has the true sun,
// stars and weather of the place, so it says that, and not that it lies there: "A fjord under the sky of", and under it
// "Bergen, Norway".
export function getSceneLine(view) {
  if (Object.hasOwn(CITY_VIEWS, view.id)) {
    return view.name;
  }
  return view.isSky ? `${view.name} over` : `${view.name} under the sky of`;
}

// The scene and its place as one text, like "Sognsvann, Oslo, Norway".
export function getSceneText(view, placeName) {
  const line = getSceneLine(view);
  return line === view.name ? `${line}, ${placeName}` : `${line} ${placeName}`;
}

// The views of the city that shows, for the arrows of the page (see ui/scene-switch.js): { count, index and view of the one that shows }, or null when there is nothing to choose.
export function getCityScenes() {
  const { city, view } = cityNow;
  const isPainted = getTestValue("painted") !== "off" && getTestValue("view") === null;
  if (city === null || view === null || city.views.length < 2 || !isPainted) {
    return null;
  }
  // At once after a click, also while the art is still on its way.
  const shown = cityNow.chosen ?? view;
  const index = city.views.findIndex((one) => one.view === shown);
  return { count: city.views.length, index, view: shown };
}

// Loads the scene after this one when all of this one is there and the page has nothing to do, so the next click finds it. The first
// start of a view takes seconds.
export function prepareNextScene() {
  const { count, index } = getCityScenes();
  const { views } = cityNow.city;
  if (isPaintedLoaded(views[index].view)) {
    prepareWhenIdle(() => isPaintedReady(views[(index + 1) % count].view));
  }
}

// Shows the view of the city that is so many steps further, around at the ends. It stays until the visitor goes to another place.
export function stepCityScene(step) {
  const { count, index } = getCityScenes();
  cityNow.chosen = cityNow.city.views[(index + step + count) % count].view;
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
