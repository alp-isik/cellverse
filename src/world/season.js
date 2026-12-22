// Which season the page shows, and the scenes of the shown place. A scene is one part of the year at a place, like "winter" or
// "dryHills". painted/painted-scenes.js says which painting shows for it.
// For testing, add ?season=winter to the address.

import { toShownTime } from "../core/time.js";
import { isBigCity, place } from "../place/place.js";
import {
  getPlaceSeasons,
  hasHotDesertAt,
  hasMediterraneanAt,
  hasMildWinterAt,
  hasRainforestAt,
  hasRiceLandAt,
  hasSavannaAt,
  hasSteppeAt,
} from "../place/climate.js";
import { getLandAt, getWaterKind } from "../place/land.js";
import { getShownWaterKind } from "./land/water.js";
import { getTestSeason } from "./sky/sun.js";

// The seasons in the order of the tour. After spring comes summer again.
const SEASON_ORDER = ["summer", "autumn", "winter", "spring"];

// The season of each scene.
export const SEASON_OF_SCENE = {
  spring: "spring",
  // By the sea, and away from it.
  summer: "summer",
  summerLake: "summer",
  autumn: "autumn",
  winter: "winter",
  mildWinter: "winter",
  harbour: "summer",
  rainforest: "summer",
  dryHills: "summer",
  desert: "summer",
  desertSpring: "spring",
  desertAutumn: "autumn",
  desertWinter: "winter",
};

// The names of the scenes that can stand beside another one of their season, for the menu.
const SCENE_TITLES = {
  summer: "Beach",
  harbour: "Harbour",
  rainforest: "Rainforest",
  dryHills: "Olive grove",
};
// Away from the sea, the summer is named after the water of the place.
const INLAND_TITLES = { lake: "Lake", river: "River", sea: "Lake", none: "Fields" };

export function getSceneTitle(sceneName) {
  return SCENE_TITLES[sceneName] ?? INLAND_TITLES[getShownWaterKind()];
}

// The more scenes of summer at a place with summer all year, after the beach. Then the tour has more than one scene. Each scene
// shows only where it fits: the harbour in a big city by the sea, the rainforest where every month is warm and wet (see
// isRainforestWith in climate-rules.js), not in a dry place like Niamey.
const MORE_SUMMER_SCENES = [
  {
    name: "harbour",
    fitsPlace: () => isBigCity(place.city) && isNearTheSea(),
  },
  { name: "rainforest", fitsPlace: () => hasRainforestAt(place.latitude, place.longitude) },
];

// The desert scene of each season. A hot desert looks the same all year, so
// each season of a desert place shows the desert.
export const DESERT_SCENE_OF_SEASON = {
  spring: "desertSpring",
  summer: "desert",
  autumn: "desertAutumn",
  winter: "desertWinter",
};

// The more scenes of a season at a place that has only that season. A place with winter all year has
// no city, so it keeps its one scene.
function getMoreScenesOf(season) {
  if (season !== "summer") {
    return [];
  }
  return MORE_SUMMER_SCENES.filter((scene) => scene.fitsPlace()).map((scene) => scene.name);
}

// South of the equator, the seasons are the other way around.
const OPPOSITE_SEASON = {
  spring: "autumn",
  summer: "winter",
  autumn: "spring",
  winter: "summer",
};

// The season the page shows: the test season, or the real season of the month at the place, from its
// climate (see climate.js). Until the climate is known, it follows the calendar.
export function getSeason(now) {
  const testSeason = getTestSeason();
  if (testSeason !== null) {
    return testSeason;
  }

  // getMonth() counts from 0: 0 is January, 11 is December. The month is the one in the shown time zone.
  const month = toShownTime(now).getMonth();
  const placeSeasons = getKnownOrGuessedSeasons();
  if (placeSeasons !== null) {
    return placeSeasons[month];
  }
  return getCalendarSeason(month);
}

// Near the equator it is warm all year, so until the climate is known, a place this close to the
// equator, in degrees of latitude, counts as summer all year. The calendar would give Singapore a winter.
// A high place there, like Quito, is cooler, and gets its real seasons when the answer comes.
const WARM_ALL_YEAR_LATITUDE = 15;

// The season of each month at the place: from its climate (see climate.js), or summer all year near
// the equator while the climate is not known. null while it is not known anywhere else.
function getKnownOrGuessedSeasons() {
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
  if (placeSeasons !== null) {
    return placeSeasons;
  }
  if (Math.abs(place.latitude) < WARM_ALL_YEAR_LATITUDE) {
    return new Array(12).fill("summer");
  }
  return null;
}

// The summer scenes of a place with a Mediterranean summer, in place of its summer scene: the dry
// hills in place of the green summer lake, and after the beach, so a place by the sea keeps its beach.
const MEDITERRANEAN_SUMMER = {
  summerLake: ["dryHills"],
  summer: ["summer", "dryHills"],
};

// The scenes of the shown place, by their names. One scene for
// each season the place really has (see climate.js), in the order of SEASON_ORDER. The shown season is
// always in it, also a test season from ?season=. Until the climate is known, the place has all 4
// (or the summer scenes near the equator, see getKnownOrGuessedSeasons).
// A hot desert gets the desert in every season (DESERT_SCENE_OF_SEASON), and no more scenes. The rain of the few years
// in the climate grid makes some of the savanna a desert, like Niamey: there the savanna wins. A place
// with one season gets more scenes of it (getMoreScenesOf). A place with a mild winter gets the mild
// winter scene, and a place away from the sea the summer lake in place of
// the beach. A place with a Mediterranean summer gets the dry hills in place of the summer lake, and
// after the beach by the sea.
export function getPlaceSceneRing(shownSeason) {
  const placeSeasons = getKnownOrGuessedSeasons();
  let seasons = SEASON_ORDER;
  if (placeSeasons !== null) {
    seasons = SEASON_ORDER.filter(
      (season) => placeSeasons.includes(season) || season === shownSeason,
    );
  }
  if (hasHotDesertAt(place.latitude, place.longitude) && !isInlandSavanna()) {
    return seasons.map((season) => DESERT_SCENE_OF_SEASON[season]);
  }
  let ring = seasons;
  if (seasons.length === 1 && isInlandRainforest() && !isInRiceHills()) {
    ring = ["rainforest"];
  } else if (seasons.length === 1) {
    ring = [seasons[0], ...getMoreScenesOf(seasons[0])];
  }
  if (isMildWinterPlace()) {
    ring = ring.map((sceneName) => (sceneName === "winter" ? "mildWinter" : sceneName));
  }
  if (!isNearTheSea()) {
    ring = ring.map((sceneName) => (sceneName === "summer" ? "summerLake" : sceneName));
  }
  if (hasMediterraneanAt(place.latitude, place.longitude) && !isInlandSavanna() && !hasSteppe()) {
    ring = ring.flatMap((sceneName) => MEDITERRANEAN_SUMMER[sceneName] ?? [sceneName]);
  }
  return ring;
}

// True when the sea is near the shown place, or while its land is not known (see getWaterKind in
// land.js). Ås, 8 km from the Oslofjord, gets the summer lake in place of the beach.
function isNearTheSea() {
  const waterKind = getWaterKind(getLandAt(place.latitude, place.longitude), isBigCity(place.city));
  if (waterKind === null || waterKind === "sea") {
    return true;
  }
  return false;
}

// True for a place in the savanna that is not by the sea. It shows the painted savanna in each season (see
// painted/painted-scenes.js).
function isInlandSavanna() {
  if (hasSavannaAt(place.latitude, place.longitude) && !isNearTheSea()) {
    return true;
  }
  return false;
}

// The summer of Ankara is as dry as the one of Rome, but no olive tree lives through its winter.
function hasSteppe() {
  return hasSteppeAt(place.latitude, place.longitude);
}

// True for a place in the rainforest that is not by the sea, like Manaus or Kisangani: it shows only the forest.
function isInlandRainforest() {
  if (hasRainforestAt(place.latitude, place.longitude) && !isNearTheSea()) {
    return true;
  }
  return false;
}

// Rice grows on steps where the land is this steep: the highest minus the lowest point within about 9 km, in meters. Ubud
// has 480 and Kandy 750. The plain of Bangkok is flat.
const RICE_RELIEF_M = 150;

// True in the hills of the warm, wet lands of Asia.
export function isInRiceHills() {
  const land = getLandAt(place.latitude, place.longitude);
  return (
    land !== null && land.reliefM >= RICE_RELIEF_M && hasRiceLandAt(place.latitude, place.longitude)
  );
}

// True when the winter at the shown place is mild (see climate.js). Near the equator it is warm all
// year, so a test winter there is mild too, also before the climate is known.
function isMildWinterPlace() {
  if (hasMildWinterAt(place.latitude, place.longitude)) {
    return true;
  }
  if (
    getPlaceSeasons(place.latitude, place.longitude) === null &&
    Math.abs(place.latitude) < WARM_ALL_YEAR_LATITUDE
  ) {
    return true;
  }
  return false;
}

// True when the shown place has the season, or while its climate is not known.
export function placeHasSeason(season) {
  const placeSeasons = getKnownOrGuessedSeasons();
  if (placeSeasons === null || placeSeasons.includes(season)) {
    return true;
  }
  return false;
}

// The season of a month by the calendar: winter is December to February in the north.
function getCalendarSeason(month) {
  let season;
  if (month === 11 || month <= 1) {
    season = "winter";
  } else if (month <= 4) {
    season = "spring";
  } else if (month <= 7) {
    season = "summer";
  } else {
    season = "autumn";
  }

  if (place.latitude < 0) {
    return OPPOSITE_SEASON[season];
  }
  return season;
}

// The scenes of a season at the shown place, like ["summer", "harbour"] for summer in Singapore. It reads the place, so it is right
// before the first frame too.
export function getScenesOfSeason(season) {
  return getPlaceSceneRing(season).filter((sceneName) => SEASON_OF_SCENE[sceneName] === season);
}
