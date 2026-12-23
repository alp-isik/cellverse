// Which painting shows for a scene of the place (see world/season.js): the lake park, the fjord, the forest, the beach, the
// harbour, the mountain valley, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the
// high dry land, the tundra, the views of a city that has its own (see cities/cities.js), or only the sky, where none of
// them is true (see true-land.js). The scene gives the season, and the land and the
// climate of the place give the view. Without a graphics card the sky shows everywhere: it still looks
// right with one picture a second.

import { prepareWhenIdle } from "../core/idle.js";
import { getPlaceKey } from "../core/place-cache.js";
import { getTestValue, setTestValue } from "../core/test-values.js";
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
import { isBigCity, place } from "../place/place.js";
import { DESERT_SCENE_OF_SEASON, getScenesOfSeason, isInRiceHills } from "../world/season.js";
import {
  getPickedSceneName,
  getSceneInView,
  getSeasonInView,
  pickSceneName,
} from "../world/camera.js";
import { getPlaceSunTimes } from "../world/sky/sun.js";
import { getShownWeatherKind, getTestWeatherKind } from "../world/weather/weather.js";
import { CITIES, getCityAt } from "./cities/cities.js";
import { makeViewKeeper } from "./cities/city-rule.js";
import {
  hasGraphicsCard,
  hasPaintedFailed,
  isPaintedLoaded,
  isPaintedReady,
  isPaintedThere,
  leavePainted,
  preparePainted,
} from "./painted-pictures.js";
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
// The landscapes, in the order of the menu.
const LAND_VIEWS = {
  fjord,
  valley,
  forest,
  lake,
  beach,
  harbour,
  hills,
  rice,
  rainforest,
  savanna,
  desert,
  steppe,
  highland,
  tundra,
};
// The sky is for the places that have no true painting (see true-land.js).
const VIEWS = { ...CITY_VIEWS, ...LAND_VIEWS, sky };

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
const DESERTS = Object.values(DESERT_SCENE_OF_SEASON);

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

// The city that shows, and the view of it that shows, or null.
let cityNow = { city: null, view: null };
// The view that the visitor chose in the menu or with the arrows: { placeKey, view }, or null: then the rules pick. It ends with
// the place.
let choice = null;

const getShownPlaceKey = () => getPlaceKey(place.latitude, place.longitude);

function getChosenView() {
  if (choice !== null && choice.placeKey !== getShownPlaceKey()) {
    choice = null;
  }
  return choice?.view ?? null;
}

const MS_PER_HOUR = 3600 * 1000;
const keepCityView = makeViewKeeper(isPaintedReady, isPaintedThere);

// The view of a city that has paintings of its own, by the light and the weather of now (see cities/city-rule.js).
function pickCityView({ name, views }) {
  const now = getPageTime();
  const chosen = getChosenView();
  return keepCityView(
    { views, key: name, chosen: views.some(({ view }) => view === chosen) ? chosen : null },
    {
      hours: now.getTime() / MS_PER_HOUR,
      hour: getCurrentHour(now),
      sunTimes: getPlaceSunTimes(now),
      weather: getShownWeatherKind(),
      isPicked: getTestWeatherKind() !== null,
    },
  );
}

// The view of a scene at the shown place: a painting of the city itself, else the one that comes nearest to the land, and the
// real sky where that land is not there.
function pickView(sceneName) {
  const isCity = isBigCity(place.city);
  const land = getLandAt(place.latitude, place.longitude);
  const waterKind = getWaterKind(land, isCity);
  const city = hasGraphicsCard() ? getCityAt(place) : null;
  cityNow = { city, view: null };
  if (!hasGraphicsCard()) {
    return sky;
  }
  if (city !== null) {
    cityNow.view = pickCityView(city);
    return cityNow.view;
  }
  const view = pickLandView(sceneName, { land, waterKind, isCity });
  // Where its land is not there, only the sky is true.
  return isLandThere(view.id, place, { land, waterKind, isCity }) ? view : sky;
}

// The painting that comes nearest to the land of the place. The order counts. The tundra comes first: no other view has its
// ice. The high dry land comes before the lakes, because it has one: Puno lies at Lake Titicaca. The steppe comes before the
// hills, because its cold winter kills olive trees. A town by the sea shows its harbour, and in summer the beach.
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

// The scene and its place as one text (see ui/scene-name.js), like "Sognsvann, Oslo, Norway". A landscape that is no real spot
// has the true sun, stars and weather of the place, so it says that, and not that it lies there: "A fjord under the sky of
// Bergen, Norway".
export function getSceneText(view, placeName) {
  if (Object.hasOwn(CITY_VIEWS, view.id)) {
    return `${view.name}, ${placeName}`;
  }
  return `${view.name} ${view.isSky ? "over" : "under the sky of"} ${placeName}`;
}

// True when the sky shows because the place has no painting yet, and not because there is no graphics card.
export function hasNoPainting(view) {
  return view.isSky === true && hasGraphicsCard() && cityNow.city === null;
}

// Gets the sky view ready, for a place that may come next. It loads only while somebody asks for it every second or so.
export function prepareSky() {
  preparePainted(sky, { isFine: true });
}

// The scenes that belong to the place now: the views of a city, or the landscapes of the season.
function getOwnScenes() {
  if (cityNow.city !== null) {
    return cityNow.city.views.map(({ view }) => ({ view }));
  }
  const scenes = getScenesOfSeason(getSeasonInView(getPageTime())).map((sceneName) => ({
    view: pickView(sceneName),
    sceneName,
  }));
  return scenes.filter(({ view }, i) => scenes.findIndex((scene) => scene.view === view) === i);
}

// What the visitor can choose, for the menu and the arrows (see ui/menu/scene-row.js and ui/scene-switch.js), or null when there
// is only the sky, because there is no graphics card. own: the scenes of the place. lands: the other landscapes. view: the one that
// shows, at once after a choice. isComing: its art is still on the way.
export function getSceneChoices() {
  if (!hasGraphicsCard()) {
    return null;
  }
  // On the globe no painting shows, so the scenes of a new place are not picked yet.
  if (shown.placeKey !== getShownPlaceKey()) {
    getPaintedScene(getSceneInView());
  }
  const own = getOwnScenes();
  const isOwn = (view) => own.some((scene) => scene.view === view);
  const lands = Object.values(LAND_VIEWS)
    .filter((view) => !isOwn(view))
    .map((view) => ({ view }));
  const view = getChosenView() ?? shown.wanted;
  return { own, lands, view, isComing: view !== shown.view };
}

// The scenes that the arrows go through: { scenes, index }, the ones of the place, or the landscapes when one of them was
// picked. null when there is nothing to choose.
export function getSceneSteps() {
  const choices = getSceneChoices();
  if (choices === null) {
    return null;
  }
  for (const scenes of [choices.own, choices.lands]) {
    const index = scenes.findIndex(({ view }) => view === choices.view);
    if (index !== -1 && scenes.length > 1) {
      return { scenes, index };
    }
    if (index !== -1) {
      return null;
    }
  }
  return null;
}

// Shows a scene until the visitor goes to another place, picks another one or goes back to now. With some
// fast clicks only the last one counts: the view before it stops loading. scene: see getSceneChoices.
export function chooseScene({ view, sceneName = null }) {
  const left = getChosenView() ?? shown.wanted;
  if (left !== null) {
    leavePainted(left);
  }
  setTestValue("view", null);
  setTestValue("scene", null);
  pickSceneName(sceneName);
  choice = sceneName === null ? { placeKey: getShownPlaceKey(), view } : null;
}

export function hasChosenScene() {
  if (getChosenView() !== null || getTestValue("view") !== null || getPickedSceneName() !== null) {
    return true;
  }
  return false;
}

// The rules pick again.
export function dropChosenScene() {
  choice = null;
  pickSceneName(null);
  setTestValue("view", null);
  setTestValue("scene", null);
}

export function stepScene(step) {
  const { scenes, index } = getSceneSteps();
  chooseScene(scenes[(index + step + scenes.length) % scenes.length]);
}

// Gets the scenes beside this one ready when all of this one is there and the page has nothing to do, so the next click finds them:
// first a small picture of both, then all of them. One thing at a time. A visitor who goes through the scenes clicks again soon, so
// then the small pictures do not wait for the art of this one.
export function prepareScenesBeside() {
  const { scenes, index } = getSceneSteps();
  const { view } = scenes[index];
  const isAllHere = isPaintedLoaded(view);
  const isChoiceShown = hasChosenScene() && view === shown.view;
  if (!isAllHere && !isChoiceShown) {
    return;
  }
  prepareWhenIdle(() => {
    const beside = [1, scenes.length - 1].map(
      (step) => scenes[(index + step) % scenes.length].view,
    );
    const steps = isAllHere ? [false, true] : [false];
    return steps.every((isFine) => beside.every((one) => preparePainted(one, { isFine })));
  });
}

// The view that shows, and the one that is wanted: at the same place the old picture stays until the art of the new one is here.
let shown = { placeKey: "", view: null, wanted: null };

function keepUntilReady(wanted) {
  const placeKey = getShownPlaceKey();
  // The first view of a place can be a guess, before its facts are read, so it must not start to load here.
  const isOldThere =
    shown.placeKey === placeKey &&
    shown.view !== null &&
    shown.view !== wanted &&
    isPaintedThere(shown.view);
  const isComing = isOldThere && !isPaintedReady(wanted) && !hasPaintedFailed(wanted);
  shown = { placeKey, view: isComing ? shown.view : wanted, wanted };
  return shown.view;
}

// The painting of a scene: { view, season, isLeaving }. isLeaving: it shows only until the next one is here. What the visitor chose comes first, then ?view=fjord in the address, which shows that
// view at every place.
export function getPaintedScene(sceneName) {
  const testView = getTestValue("view") ?? "";
  const picked = pickView(sceneName);
  const wanted = getChosenView() ?? (Object.hasOwn(VIEWS, testView) ? VIEWS[testView] : picked);
  const view = keepUntilReady(wanted);
  return { view, season: SEASONS[sceneName], isLeaving: view !== wanted };
}
