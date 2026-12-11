// The table of the scenes of the world: the drawing functions, colors and models of each one, and the
// scenes of a season at the shown place.

import { HORIZON_Y } from "../drawing/canvas.js";
import { getShownWaterKind, getWaterTopY, hasWaterInFront } from "../drawing/water.js";
import {
  getSpringColors,
  SPRING_MODELS,
  drawSpring,
  drawSpringBase,
  drawSpringFarLand,
  drawSpringCoast,
  getMeadowTopY,
} from "../seasons/spring.js";
import {
  SUMMER_MODELS,
  drawSummer,
  drawSummerBase,
  getSummerColors,
  getWaterLineY,
} from "../seasons/summer/summer.js";
import {
  BAY_COLORS,
  BAY_MODELS,
  drawBay,
  drawBayBase,
  drawBayFarLand,
  getLawnTopY,
} from "../seasons/bay.js";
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
import {
  DESERT_COLORS,
  makeDesertModels,
  drawDesert,
  drawDesertBase,
  drawDesertFarLand,
  getDuneTopY,
} from "../seasons/desert.js";
import {
  DRY_HILLS_COLORS,
  DRY_HILLS_MODELS,
  drawDryHills,
  drawDryHillsBase,
  drawDryHillsFarLand,
  getDryHillsTopY,
} from "../seasons/dry-hills.js";
import { getPlaceSceneRing } from "./season.js";

// One scene for each season, and more scenes for a season at a place that has only that season (see
// getMoreScenesOf in season.js). The key is the scene's name. season is the season it shows: the panel,
// the people and the season rule use that. title names the scene in the panel, like "summer, bay, day".
// draw draws the whole scene. drawBase draws only its mountains, water and ground, over a range of x,
// for the strip between two seasons (see joins.js). isBaseMoving is true when the base moves,
// like the tide on the summer beach, so it cannot be cached.
// getGroundTopY(x, time) gives the y where the ground in front starts, so a join can match it.
// getWaterTopY(x, time) gives the y where the water starts: the horizon, the far bank of a river, or
// the ground in front where the place has no water (see water.js). A join matches it too.
// drawFarLand draws the mountains and the far shore for a join. Summer has open sea there, so it has none.
// drawCoast draws more on the far shore in a join next to summer, like spring's cape cottages and pier.
// The other scenes have none.
// hasReflection is true when the sun and moon shine on the water. The winter lake is ice, so it has none.
// The lake scenes follow the water of the place (see water.js), so their title and reflection
// are getters.
// groundColorNames are the colors of the ground, which settled snow turns white (see snow.js).
// frostColorNames are the colors of the grass, which frost turns white on a cold night (see frost.js).
// Only the mild winter has them: the other scenes are too warm, or under snow.
// models are the parts of the scene (see models.js). They are drawn in the cache named after the
// scene.
export const SCENES = {
  // The colors of spring follow the place: its trees are green, bird cherry or cherry (see spring.js).
  // So colors is a getter: each read asks spring.js for the colors of the shown place.
  spring: {
    season: "spring",
    title: "Meadow",
    get colors() {
      return getSpringColors();
    },
    draw: drawSpring,
    drawBase: drawSpringBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getMeadowTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getMeadowTopY(x)),
    drawFarLand: drawSpringFarLand,
    drawCoast: drawSpringCoast,
    get hasReflection() {
      return hasWaterInFront();
    },
    models: SPRING_MODELS,
    groundColorNames: [
      "meadowLight",
      "meadow",
      "grass",
      "walkPath",
      "walkPathEdge",
      "walkPathMark",
    ],
  },
  // The colors of the beach follow the trees of the place: palms, leafy trees or a birch
  // (see summer.js), so colors is a getter too.
  summer: {
    season: "summer",
    title: "Beach",
    get colors() {
      return getSummerColors();
    },
    draw: drawSummer,
    drawBase: drawSummerBase,
    isBaseMoving: true,
    getGroundTopY: (x, time) => getWaterLineY(x, time),
    getWaterTopY: () => HORIZON_Y,
    drawFarLand: null,
    drawCoast: null,
    hasReflection: true,
    models: SUMMER_MODELS,
    groundColorNames: ["sand", "wetSand", "sandDot", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  autumn: {
    season: "autumn",
    title: "Hills",
    colors: AUTUMN_COLORS,
    draw: drawAutumn,
    drawBase: drawAutumnBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getHillTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getHillTopY(x)),
    drawFarLand: drawAutumnFarLand,
    drawCoast: null,
    get hasReflection() {
      return hasWaterInFront();
    },
    models: AUTUMN_MODELS,
    groundColorNames: ["hill", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  winter: {
    season: "winter",
    get title() {
      return WINTER_TITLES[getShownWaterKind()];
    },
    colors: WINTER_COLORS,
    draw: drawWinter,
    drawBase: drawWinterBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getSnowFieldTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getSnowFieldTopY(x)),
    drawFarLand: drawWinterFarLand,
    drawCoast: null,
    // Only the sea stays open: a lake or a river is ice.
    get hasReflection() {
      return getShownWaterKind() === "sea";
    },
    models: WINTER_MODELS,
    groundColorNames: [],
  },
  // The mild winter, in place of the frozen lake where the winter is mild (see mild-winter.js).
  mildWinter: {
    season: "winter",
    title: "Park",
    colors: MILD_WINTER_COLORS,
    draw: drawMildWinter,
    drawBase: drawMildWinterBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getParkTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getParkTopY(x)),
    drawFarLand: drawMildWinterFarLand,
    drawCoast: null,
    get hasReflection() {
      return hasWaterInFront();
    },
    models: MILD_WINTER_MODELS,
    groundColorNames: [
      "meadowLight",
      "meadow",
      "grass",
      "walkPath",
      "walkPathEdge",
      "walkPathMark",
    ],
    frostColorNames: ["meadowLight", "meadow", "grass", "grassTuft"],
    // The path is wet in a mild winter, so the scene draws its puddles also when it does not rain.
    hasPuddlesAlways: true,
  },
  // The summer lake, in place of the beach at a place away from the sea (see summer-lake.js).
  summerLake: {
    season: "summer",
    get title() {
      return SUMMER_LAKE_TITLES[getShownWaterKind()];
    },
    colors: SUMMER_LAKE_COLORS,
    draw: drawSummerLake,
    drawBase: drawSummerLakeBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getSummerLakeMeadowTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getSummerLakeMeadowTopY(x)),
    drawFarLand: drawSummerLakeFarLand,
    drawCoast: null,
    get hasReflection() {
      return hasWaterInFront();
    },
    models: SUMMER_LAKE_MODELS,
    groundColorNames: [
      "meadowLight",
      "meadow",
      "grass",
      "walkPath",
      "walkPathEdge",
      "walkPathMark",
    ],
  },
  // The bay, a second summer scene with a far shore, so the skyline shows (see bay.js).
  bay: {
    season: "summer",
    title: "Bay",
    colors: BAY_COLORS,
    draw: drawBay,
    drawBase: drawBayBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getLawnTopY(x),
    getWaterTopY: () => HORIZON_Y,
    drawFarLand: drawBayFarLand,
    drawCoast: null,
    hasReflection: true,
    models: BAY_MODELS,
    groundColorNames: [
      "meadowLight",
      "meadow",
      "grass",
      "walkPath",
      "walkPathEdge",
      "walkPathMark",
    ],
  },
  // The harbour, a third summer scene: a stone quay with moored boats (see harbour.js).
  harbour: {
    season: "summer",
    title: "Harbour",
    colors: HARBOUR_COLORS,
    draw: drawHarbour,
    drawBase: drawHarbourBase,
    isBaseMoving: false,
    getGroundTopY: () => getQuayTopY(),
    getWaterTopY: () => HORIZON_Y,
    drawFarLand: drawHarbourFarLand,
    drawCoast: null,
    hasReflection: true,
    models: HARBOUR_MODELS,
    groundColorNames: ["coping", "paving", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The rainforest bay, a fourth summer scene: misty jungle hills and banana plants (see rainforest.js).
  rainforest: {
    season: "summer",
    title: "Rainforest",
    colors: RAINFOREST_COLORS,
    draw: drawRainforest,
    drawBase: drawRainforestBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getFloorTopY(x),
    getWaterTopY: () => HORIZON_Y,
    drawFarLand: drawRainforestFarLand,
    drawCoast: null,
    hasReflection: true,
    models: RAINFOREST_MODELS,
    groundColorNames: ["meadowLight", "meadow", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  // The hot desert, in every season of a hot, dry place (see desert.js and DESERT_SCENE_OF_SEASON in
  // season.js). It looks the same all year, so each season has the same drawing.
  desert: makeDesertScene("desert", "summer"),
  desertSpring: makeDesertScene("desertSpring", "spring"),
  desertAutumn: makeDesertScene("desertAutumn", "autumn"),
  desertWinter: makeDesertScene("desertWinter", "winter"),
  // The dry summer hills with olive trees, at a place with hot, dry summers (see dry-hills.js and
  // getPlaceSceneRing in season.js).
  dryHills: {
    season: "summer",
    title: "Olive grove",
    colors: DRY_HILLS_COLORS,
    draw: drawDryHills,
    drawBase: drawDryHillsBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getDryHillsTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getDryHillsTopY(x)),
    drawFarLand: drawDryHillsFarLand,
    drawCoast: null,
    get hasReflection() {
      return hasWaterInFront();
    },
    models: DRY_HILLS_MODELS,
    groundColorNames: [
      "meadowLight",
      "meadow",
      "grass",
      "walkPath",
      "walkPathEdge",
      "walkPathMark",
    ],
  },
};

// The desert scene sceneName, of a season (see SCENES).
function makeDesertScene(sceneName, season) {
  const models = makeDesertModels(sceneName);
  return {
    season,
    get title() {
      return DESERT_TITLES[getShownWaterKind()];
    },
    colors: DESERT_COLORS,
    draw: (colors, time, sky) => drawDesert(colors, time, sky, sceneName, models),
    drawBase: drawDesertBase,
    isBaseMoving: false,
    getGroundTopY: (x) => getDuneTopY(x),
    getWaterTopY: (x) => getWaterTopY(x, getDuneTopY(x)),
    drawFarLand: drawDesertFarLand,
    drawCoast: null,
    get hasReflection() {
      return hasWaterInFront();
    },
    models,
    groundColorNames: ["sand", "sandLight", "rippleLight", "walkPath", "walkPathMark"],
  };
}

// The titles of the scenes that follow the water of the place (see water.js). The summer lake
// never stands by the sea: there the beach shows.
const WINTER_TITLES = {
  lake: "Frozen lake",
  river: "Frozen river",
  sea: "Snowy coast",
  none: "Snowy fields",
};

const SUMMER_LAKE_TITLES = { lake: "Lake", river: "River", sea: "Lake", none: "Fields" };

const DESERT_TITLES = {
  lake: "Oasis lake",
  river: "Desert river",
  sea: "Desert coast",
  none: "Desert",
};

// The scenes of a season at the shown place, left to right, like ["summer", "bay"] for summer in the
// tropics. It reads the place, not the camera's ring, so it is right before the first frame too.
export function getScenesOfSeason(season) {
  return getPlaceSceneRing(season).filter((sceneName) => SCENES[sceneName].season === season);
}
