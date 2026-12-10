// The scenes of the world: the drawing functions of each one, and which season the page shows.
// For testing, add ?season=winter to the address.

import { toShownTime } from "../../core/time.js";
import { tintColors } from "../drawing/colors.js";
import { getTestSeason } from "../sky/sun.js";
import { place } from "../../place/place.js";
import { getBeachTreesAt, getPlaceSeasons, hasMildWinterAt, hasRainforestAt } from "../../place/climate.js";
import { isBigCity } from "../places/skyline.js";
import { getLandAt, getWaterKind } from "../../place/land.js";
import { HORIZON_Y } from "../drawing/canvas.js";
import { getShownWaterKind, getWaterTopY } from "../drawing/water-kinds.js";
import { SEASON_ORDER } from "./layout.js";
import {
  getSpringColors,
  SPRING_MODELS,
  drawSpring,
  drawSpringBase,
  drawSpringFarLand,
  getMeadowTopY,
} from "../seasons/spring.js";
import {
  SUMMER_MODELS,
  drawSummer,
  drawSummerBase,
  getSummerColors,
  getWaterLineY,
} from "../seasons/summer.js";
import { BAY_COLORS, BAY_MODELS, drawBay, drawBayBase, drawBayFarLand, getLawnTopY } from "../seasons/bay.js";
import {
  HARBOUR_COLORS,
  HARBOUR_MODELS,
  drawHarbour,
  drawHarbourBase,
  drawHarbourFarLand,
  getQuayTopY,
} from "../seasons/harbour.js";
import {
  RAINFOREST_COLORS,
  RAINFOREST_MODELS,
  drawRainforest,
  drawRainforestBase,
  drawRainforestFarLand,
  getFloorTopY,
} from "../seasons/rainforest.js";
import {
  AUTUMN_COLORS,
  AUTUMN_MODELS,
  drawAutumn,
  drawAutumnBase,
  drawAutumnFarLand,
  getHillTopY,
} from "../seasons/autumn.js";
import {
  WINTER_COLORS,
  WINTER_MODELS,
  drawWinter,
  drawWinterBase,
  drawWinterFarLand,
  getSnowFieldTopY,
} from "../seasons/winter/winter.js";
import {
  MILD_WINTER_COLORS,
  MILD_WINTER_MODELS,
  drawMildWinter,
  drawMildWinterBase,
  drawMildWinterFarLand,
  getParkTopY,
} from "../seasons/mild-winter.js";
import {
  SUMMER_LAKE_COLORS,
  SUMMER_LAKE_MODELS,
  drawSummerLake,
  drawSummerLakeBase,
  drawSummerLakeFarLand,
  getSummerLakeMeadowTopY,
} from "../seasons/summer-lake.js";

// One scene for each season, and more scenes for a season at a place that has only that season (see
// getMoreScenesOf). The key is the scene's name. season is the season it shows: the panel, the people
// and the season rule use that. title names the scene in the panel, like "summer, bay, day".
// draw draws the whole scene. drawBase draws only its mountains, water and ground, over a range of x,
// for the strip between two seasons (see joins.js). isBaseMoving is true when the base moves,
// like the tide on the summer beach, so it cannot be cached.
// getGroundTopY(x, time) gives the y where the ground in front starts, so a join can match it.
// getWaterTopY(x, time) gives the y where the water starts: the horizon, the far bank of a river, or
// the ground in front where the place has no water (see water-kinds.js). A join matches it too.
// drawFarLand draws the mountains and the far shore for a join. Summer has open sea there, so it has none.
// hasReflection is true when the sun and moon shine on the water. The winter lake is ice, so it has none.
// The lake scenes follow the water of the place (see water-kinds.js), so their title and reflection
// are getters.
// groundColorNames are the colors of the ground, which settled snow turns white (see snow.js).
// frostColorNames are the colors of the grass, which frost turns white on a cold night (see frost.js).
// Only the mild winter has them: the other scenes are too warm, or under snow.
// models are the parts the edit mode can drag (see edit.js). They are drawn in the cache named after
// the scene.
export const SCENES = {
  // The colors of spring follow the place: its trees are green, bird cherry or cherry (see spring.js).
  // So colors is a getter: each read asks spring.js for the colors of the shown place.
  spring: {
    season: "spring", title: "Meadow", get colors() { return getSpringColors(); }, draw: drawSpring, drawBase: drawSpringBase, isBaseMoving: false,
    getGroundTopY: (x) => getMeadowTopY(x), getWaterTopY: (x) => getWaterTopY(x, getMeadowTopY(x)),
    drawFarLand: drawSpringFarLand, get hasReflection() { return hasOpenWater(); },
    models: SPRING_MODELS, groundColorNames: ["meadowLight", "meadow", "grass", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The colors of the beach follow the trees of the place: palms, leafy trees or a birch
  // (see summer.js), so colors is a getter too.
  summer: {
    season: "summer", title: "Beach", get colors() { return getSummerColors(); }, draw: drawSummer, drawBase: drawSummerBase, isBaseMoving: true,
    getGroundTopY: (x, time) => getWaterLineY(x, time), getWaterTopY: () => HORIZON_Y, drawFarLand: null, hasReflection: true,
    models: SUMMER_MODELS, groundColorNames: ["sand", "wetSand", "sandDot", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  autumn: {
    season: "autumn", title: "Hills", colors: AUTUMN_COLORS, draw: drawAutumn, drawBase: drawAutumnBase, isBaseMoving: false,
    getGroundTopY: (x) => getHillTopY(x), getWaterTopY: (x) => getWaterTopY(x, getHillTopY(x)),
    drawFarLand: drawAutumnFarLand, get hasReflection() { return hasOpenWater(); },
    models: AUTUMN_MODELS, groundColorNames: ["hill", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  winter: {
    season: "winter", get title() { return WINTER_TITLES[getShownWaterKind()]; }, colors: WINTER_COLORS, draw: drawWinter,
    drawBase: drawWinterBase, isBaseMoving: false, getGroundTopY: (x) => getSnowFieldTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getSnowFieldTopY(x)), drawFarLand: drawWinterFarLand,
    // Only the sea stays open: a lake or a river is ice.
    get hasReflection() { return getShownWaterKind() === "sea"; },
    models: WINTER_MODELS, groundColorNames: [],
  },
  // The mild winter, in place of the frozen lake where the winter is mild (see mild-winter.js).
  mildWinter: {
    season: "winter", title: "Park", colors: MILD_WINTER_COLORS, draw: drawMildWinter, drawBase: drawMildWinterBase,
    isBaseMoving: false, getGroundTopY: (x) => getParkTopY(x), getWaterTopY: (x) => getWaterTopY(x, getParkTopY(x)),
    drawFarLand: drawMildWinterFarLand, get hasReflection() { return hasOpenWater(); },
    models: MILD_WINTER_MODELS, groundColorNames: ["meadowLight", "meadow", "grass", "walkPath", "walkPathEdge", "walkPathMark"],
    frostColorNames: ["meadowLight", "meadow", "grass", "grassTuft"],
    // The path is wet in a mild winter, so the scene draws its puddles also when it does not rain.
    hasPuddlesAlways: true,
  },
  // The summer lake, in place of the beach at a place away from the sea (see summer-lake.js).
  summerLake: {
    season: "summer", get title() { return SUMMER_LAKE_TITLES[getShownWaterKind()]; }, colors: SUMMER_LAKE_COLORS,
    draw: drawSummerLake, drawBase: drawSummerLakeBase, isBaseMoving: false,
    getGroundTopY: (x) => getSummerLakeMeadowTopY(x), getWaterTopY: (x) => getWaterTopY(x, getSummerLakeMeadowTopY(x)),
    drawFarLand: drawSummerLakeFarLand, get hasReflection() { return hasOpenWater(); }, models: SUMMER_LAKE_MODELS,
    groundColorNames: ["meadowLight", "meadow", "grass", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The bay, a second summer scene with a far shore, so the skyline shows (see bay.js).
  bay: {
    season: "summer", title: "Bay", colors: BAY_COLORS, draw: drawBay, drawBase: drawBayBase, isBaseMoving: false,
    getGroundTopY: (x) => getLawnTopY(x), getWaterTopY: () => HORIZON_Y, drawFarLand: drawBayFarLand, hasReflection: true,
    models: BAY_MODELS, groundColorNames: ["meadowLight", "meadow", "grass", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The harbour, a third summer scene: a stone quay with moored boats (see harbour.js).
  harbour: {
    season: "summer", title: "Harbour", colors: HARBOUR_COLORS, draw: drawHarbour, drawBase: drawHarbourBase,
    isBaseMoving: false, getGroundTopY: () => getQuayTopY(), getWaterTopY: () => HORIZON_Y, drawFarLand: drawHarbourFarLand,
    hasReflection: true,
    models: HARBOUR_MODELS, groundColorNames: ["coping", "paving", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The rainforest bay, a fourth summer scene: misty jungle hills and banana plants (see rainforest.js).
  rainforest: {
    season: "summer", title: "Rainforest", colors: RAINFOREST_COLORS, draw: drawRainforest,
    drawBase: drawRainforestBase, isBaseMoving: false, getGroundTopY: (x) => getFloorTopY(x), getWaterTopY: () => HORIZON_Y,
    drawFarLand: drawRainforestFarLand, hasReflection: true, models: RAINFOREST_MODELS,
    groundColorNames: ["meadowLight", "meadow", "walkPath", "walkPathEdge", "walkPathMark"],
  },
};

// The titles of the scenes that follow the water of the place (see water-kinds.js). The summer lake
// never stands by the sea: there the beach shows.
const WINTER_TITLES = { lake: "Frozen lake", river: "Frozen river", sea: "Snowy coast", none: "Snowy fields" };
const SUMMER_LAKE_TITLES = { lake: "Lake", river: "River", sea: "Lake", none: "Fields" };

// True when a lake scene has open water in front, so the sun and moon shine on it.
function hasOpenWater() {
  if (getShownWaterKind() === "none") {
    return false;
  }
  return true;
}

// The more scenes of summer at a place with summer all year, after the beach. Then the world has more
// than one scene, and the tour moves and shows the place, like the skyline of Singapore in the bay.
// Each scene shows only where it fits: the harbour in a big city, the rainforest where every month is
// warm and wet (see isRainforestWith in climate.js), not in a dry place like Niamey.
const MORE_SUMMER_SCENES = [
  { name: "bay", fitsPlace: () => true },
  { name: "harbour", fitsPlace: () => isBigCity(place.city) },
  { name: "rainforest", fitsPlace: () => hasRainforestAt(place.latitude, place.longitude) },
];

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

// The scenes of the world for the shown place, by their names in SCENES (see layout.js). One scene for
// each season the place really has (see climate.js), in the order of SEASON_ORDER. The shown season is
// always in it, also a test season from ?season=. Until the climate is known, the world has all 4
// (or the summer scenes near the equator, see getKnownOrGuessedSeasons).
// A place with one season gets more scenes of it (getMoreScenesOf). A place with a mild winter
// gets the mild winter scene in place of the frozen lake, and a place away from the sea the summer
// lake in place of the beach. The lake scenes then follow the water of the place (see water-kinds.js).
export function getPlaceSceneRing(shownSeason) {
  const placeSeasons = getKnownOrGuessedSeasons();
  let seasons = SEASON_ORDER;
  if (placeSeasons !== null) {
    seasons = SEASON_ORDER.filter((season) => placeSeasons.includes(season) || season === shownSeason);
  }
  let ring = seasons;
  if (seasons.length === 1) {
    ring = [seasons[0], ...getMoreScenesOf(seasons[0])];
  }
  if (isMildWinterPlace()) {
    ring = ring.map((sceneName) => (sceneName === "winter" ? "mildWinter" : sceneName));
  }
  if (!isNearTheSea()) {
    ring = ring.map((sceneName) => (sceneName === "summer" ? "summerLake" : sceneName));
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

// True when the winter at the shown place is mild (see climate.js). Near the equator it is warm all
// year, so a test winter there is mild too, also before the climate is known.
function isMildWinterPlace() {
  if (hasMildWinterAt(place.latitude, place.longitude)) {
    return true;
  }
  if (getPlaceSeasons(place.latitude, place.longitude) === null && Math.abs(place.latitude) < WARM_ALL_YEAR_LATITUDE) {
    return true;
  }
  return false;
}

// The trees on the summer beach of the shown place (see getBeachTreesWith in climate.js). Until the
// climate is known, palms near the equator, and a birch elsewhere, like the frozen lake.
export function getPlaceBeachTrees() {
  const beachTrees = getBeachTreesAt(place.latitude, place.longitude);
  if (beachTrees !== null) {
    return beachTrees;
  }
  if (Math.abs(place.latitude) < WARM_ALL_YEAR_LATITUDE) {
    return "palms";
  }
  return "birch";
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

// The scenes of a season at the shown place, left to right, like ["summer", "bay"] for summer in the
// tropics. It reads the place, not the camera's ring, so it is right before the first frame too.
export function getScenesOfSeason(season) {
  return getPlaceSceneRing(season).filter((sceneName) => SCENES[sceneName].season === season);
}

// The colors of a season for a part from that season that stands in another one, like a cherry tree in
// autumn (see the Add list in edit.js). shownColors are the colors the other season draws with. They
// hold the sky's tint (skyTint, see camera.js), so the part gets the same dawn, dusk or night look.
// The last answer for each season is kept, so a part drawn in every frame does not tint again.
const lastSeasonColors = {};

export function getSeasonColorsLike(season, shownColors) {
  const key = [shownColors.skyTint, shownColors.skyTintAmount, shownColors.nightShare, shownColors.isStrongWind].join(" ");
  const last = lastSeasonColors[season];
  if (last !== undefined && last.key === key) {
    return last.colors;
  }
  const colors = tintColors(SCENES[season].colors, shownColors.skyTint, shownColors.skyTintAmount);
  colors.nightShare = shownColors.nightShare;
  colors.isStrongWind = shownColors.isStrongWind;
  lastSeasonColors[season] = { key, colors };
  return colors;
}
