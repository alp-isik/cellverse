// The four seasons: the drawing functions of each one, and which season the page shows.
// For testing, add ?season=winter to the address.

import { toShownTime } from "../../core/time.js";
import { tintColors } from "../drawing/colors.js";
import { getTestSeason, place } from "../sky/sun.js";
import { getPlaceSeasons } from "./climate.js";
import { SEASON_ORDER } from "./layout.js";
import {
  SPRING_COLORS,
  SPRING_MODELS,
  drawSpring,
  drawSpringBase,
  drawSpringFarLand,
  getMeadowTopY,
} from "../seasons/spring.js";
import {
  SUMMER_COLORS,
  SUMMER_MODELS,
  drawSummer,
  drawSummerBase,
  getWaterLineY,
} from "../seasons/summer.js";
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

// draw draws the whole scene. drawBase draws only its mountains, water and ground, over a range of x,
// for the strip between two seasons (see joins.js). isBaseMoving is true when the base moves,
// like the tide on the summer beach, so it cannot be cached.
// getGroundTopY(x, time) gives the y where the ground in front starts, so a join can match it.
// drawFarLand draws the mountains and the far shore for a join. Summer has open sea there, so it has none.
// hasReflection is true when the sun and moon shine on the water. The winter lake is ice, so it has none.
// groundColorNames are the colors of the ground, which settled snow turns white (see snow.js).
// models are the parts the edit mode can drag (see edit.js). They are drawn in the cache named after
// the season.
export const SCENES = {
  spring: {
    colors: SPRING_COLORS, draw: drawSpring, drawBase: drawSpringBase, isBaseMoving: false,
    getGroundTopY: (x) => getMeadowTopY(x), drawFarLand: drawSpringFarLand, hasReflection: true,
    models: SPRING_MODELS, groundColorNames: ["meadowLight", "meadow", "grass", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  summer: {
    colors: SUMMER_COLORS, draw: drawSummer, drawBase: drawSummerBase, isBaseMoving: true,
    getGroundTopY: (x, time) => getWaterLineY(x, time), drawFarLand: null, hasReflection: true,
    models: SUMMER_MODELS, groundColorNames: ["sand", "wetSand", "sandDot", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  autumn: {
    colors: AUTUMN_COLORS, draw: drawAutumn, drawBase: drawAutumnBase, isBaseMoving: false,
    getGroundTopY: (x) => getHillTopY(x), drawFarLand: drawAutumnFarLand, hasReflection: true,
    models: AUTUMN_MODELS, groundColorNames: ["hill", "walkPath", "walkPathEdge", "walkPathMark"],
  },
  winter: {
    colors: WINTER_COLORS, draw: drawWinter, drawBase: drawWinterBase, isBaseMoving: false,
    getGroundTopY: (x) => getSnowFieldTopY(x), drawFarLand: drawWinterFarLand, hasReflection: false,
    models: WINTER_MODELS, groundColorNames: [],
  },
};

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
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
  if (placeSeasons !== null) {
    return placeSeasons[month];
  }
  return getCalendarSeason(month);
}

// The seasons of the world for the shown place, in the order of SEASON_ORDER: only the ones it really
// has (see climate.js). The shown season is always in it, also a test season from ?season=.
// Until the climate is known, the world has all 4.
export function getPlaceSeasonRing(shownSeason) {
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
  if (placeSeasons === null) {
    return SEASON_ORDER;
  }
  return SEASON_ORDER.filter((season) => placeSeasons.includes(season) || season === shownSeason);
}

// True when the shown place has the season, or while its climate is not known.
export function placeHasSeason(season) {
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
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
