// The four seasons: the drawing functions of each one, and which season the page shows.
// For testing, add ?season=winter to the address.

// draw draws the whole scene. drawBase draws only its mountains, water and ground, over a range of x,
// for the strip between two seasons (see joins.js). isBaseMoving is true when the base moves,
// like the tide on the summer beach, so it cannot be cached.
// getGroundTopY(x, time) gives the y where the ground in front starts, so a join can match it.
// drawFarLand draws the mountains and the far shore for a join. Summer has open sea there, so it has none.
// hasReflection is true when the sun and moon shine on the water. The winter lake is ice, so it has none.
// models are the parts the edit mode can drag (see edit.js). They are drawn in the cache named after
// the season.
const SCENES = {
  spring: {
    colors: SPRING_COLORS, draw: drawSpring, drawBase: drawSpringBase, isBaseMoving: false,
    getGroundTopY: (x) => getMeadowTopY(x), drawFarLand: drawSpringFarLand, hasReflection: true,
    models: SPRING_MODELS,
  },
  summer: {
    colors: SUMMER_COLORS, draw: drawSummer, drawBase: drawSummerBase, isBaseMoving: true,
    getGroundTopY: (x, time) => getWaterLineY(x, time), drawFarLand: null, hasReflection: true,
    models: SUMMER_MODELS,
  },
  autumn: {
    colors: AUTUMN_COLORS, draw: drawAutumn, drawBase: drawAutumnBase, isBaseMoving: false,
    getGroundTopY: (x) => getHillTopY(x), drawFarLand: drawAutumnFarLand, hasReflection: true,
    models: AUTUMN_MODELS,
  },
  winter: {
    colors: WINTER_COLORS, draw: drawWinter, drawBase: drawWinterBase, isBaseMoving: false,
    getGroundTopY: (x) => getSnowFieldTopY(x), drawFarLand: drawWinterFarLand, hasReflection: false,
    models: WINTER_MODELS,
  },
};

// South of the equator, the seasons are the other way around.
const OPPOSITE_SEASON = {
  spring: "autumn",
  summer: "winter",
  autumn: "spring",
  winter: "summer",
};

// Counted from 0: 0 is January. Used for the sun when testing a season.
const MIDDLE_MONTH_OF_SEASON = {
  spring: 3,
  summer: 6,
  autumn: 9,
  winter: 0,
};

// Returns the season from ?season= in the address, or null if there is no valid one.
function getTestSeason() {
  const testSeason = getTestValue("season");
  if (Object.keys(SCENES).includes(testSeason)) {
    return testSeason;
  }
  return null;
}

// The date the sun follows. With ?season= set, it is the 15th of a month in the middle
// of that season, so a test of summer gets long summer days.
function getSunDate(now) {
  const testSeason = getTestSeason();
  if (testSeason === null) {
    return now;
  }
  return new Date(now.getFullYear(), MIDDLE_MONTH_OF_SEASON[testSeason], 15);
}

function getSeason(now) {
  const testSeason = getTestSeason();
  if (testSeason !== null) {
    return testSeason;
  }

  // getMonth() counts from 0: 0 is January, 11 is December.
  const month = now.getMonth();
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
