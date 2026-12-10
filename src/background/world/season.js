// Which season the page shows, and the scenes of the world at the shown place (the table of the scenes
// is in scenes.js).
// For testing, add ?season=winter to the address.

import { getShownDate, toShownTime } from "../../core/time.js";
import { getTestValue } from "../../core/test-values.js";
import { place } from "../../place/place.js";
import { getBeachTreesAt, getMiddleMonthOf, getPlaceSeasons, hasMildWinterAt, hasRainforestAt } from "../../place/climate.js";
import { isBigCity } from "../places/skyline.js";
import { getLandAt, getWaterKind } from "../../place/land.js";
import { SEASON_ORDER } from "./layout.js";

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

// Counted from 0: 0 is January. The middle month of each season in the north, by the calendar.
const MIDDLE_MONTH_OF_SEASON = {
  spring: 3,
  summer: 6,
  autumn: 9,
  winter: 0,
};

// Returns the season from ?season= in the address, or null if there is no valid one.
export function getTestSeason() {
  const testSeason = getTestValue("season");
  if (Object.keys(MIDDLE_MONTH_OF_SEASON).includes(testSeason)) {
    return testSeason;
  }
  return null;
}

// The date the sun follows. With ?season= set, it is the 15th of a month in the middle
// of that season, so a test of summer gets long summer days.
export function getSunDate(now) {
  const testSeason = getTestSeason();
  if (testSeason === null) {
    return now;
  }
  return getShownDate(toShownTime(now).getFullYear(), getMiddleMonthOfSeason(testSeason), 15, 12);
}

// The middle month of a season at the shown place, counted from 0 (January), for a day in that season.
// It follows the climate of the place (see climate.js). Without it, it follows the calendar, 6 months
// later south of the equator: summer in Sydney is in January.
export function getMiddleMonthOfSeason(season) {
  const placeSeasons = getPlaceSeasons(place.latitude, place.longitude);
  if (placeSeasons !== null) {
    const middleMonth = getMiddleMonthOf(placeSeasons, season);
    if (middleMonth !== null) {
      return middleMonth;
    }
  }
  if (place.latitude < 0) {
    return (MIDDLE_MONTH_OF_SEASON[season] + 6) % 12;
  }
  return MIDDLE_MONTH_OF_SEASON[season];
}
