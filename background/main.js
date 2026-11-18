// Picks the season and the time of day, and draws the background 12 times per second.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// Add ?demo for a panel to click through them.

const FRAMES_PER_SECOND = 12;

// draw draws the whole scene. drawBase draws only its mountains, water and ground, over a range of x,
// for the strip between two seasons (see joins.js). isBaseMoving is true when the base moves,
// like the tide on the summer beach, so it cannot be cached.
// getGroundTopY(x, time) gives the y where the ground in front starts, so a join can match it.
// drawFarLand draws the mountains and the far shore for a join. Summer has open sea there, so it has none.
// hasReflection is true when the sun and moon shine on the water. The winter lake is ice, so it has none.
const SCENES = {
  spring: {
    colors: SPRING_COLORS, draw: drawSpring, drawBase: drawSpringBase, isBaseMoving: false,
    getGroundTopY: (x) => getMeadowTopY(x), drawFarLand: drawSpringFarLand, hasReflection: true,
  },
  summer: {
    colors: SUMMER_COLORS, draw: drawSummer, drawBase: drawSummerBase, isBaseMoving: true,
    getGroundTopY: (x, time) => getWaterLineY(x, time), drawFarLand: null, hasReflection: true,
  },
  autumn: {
    colors: AUTUMN_COLORS, draw: drawAutumn, drawBase: drawAutumnBase, isBaseMoving: false,
    getGroundTopY: (x) => getHillTopY(x), drawFarLand: drawAutumnFarLand, hasReflection: true,
  },
  winter: {
    colors: WINTER_COLORS, draw: drawWinter, drawBase: drawWinterBase, isBaseMoving: false,
    getGroundTopY: (x) => getSnowFieldTopY(x), drawFarLand: drawWinterFarLand, hasReflection: false,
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

function getTestValue(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Returns the hour as a decimal number, for example 13.5 for 13:30.
// Seconds count too, so the sun moves smoothly when the demo speeds up the time.
function getCurrentHour(now) {
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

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

// Counts how often the layers were drawn. A scene layer that is not from this round is drawn again.
let layerRound = 0;
let lastLayerTime = -Infinity;

// The hour, the sun times, the sky colors and where the sun or moon is, for the page time now.
function getSkyState(now) {
  const hour = getCurrentHour(now);
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  return {
    hour: hour,
    sunTimes: sunTimes,
    skyColors: getSkyColors(hour, sunTimes),
    lightPosition: getSkyLightPosition(hour, sunTimes),
  };
}

function drawSkyLayer(sky, time) {
  drawSky(sky.skyColors);
  if (sky.skyColors.starBrightness > 0) {
    drawStars(time, sky.skyColors.starBrightness);
  }
  if (isSunUp(sky.hour, sky.sunTimes)) {
    drawSun(sky.skyColors, sky.lightPosition);
  } else {
    drawMoon(sky.lightPosition);
  }
  drawClouds(sky.skyColors, time);
  drawBirds(sky.skyColors, time);
}

// Moves the camera to where it is now, and puts the layers on the screen (see camera.js).
function putWorldOnScreen(now, time, sky) {
  const cameraPosition = updateCamera(getSeason(now), time);
  drawWorld(cameraPosition, {
    skyColors: sky.skyColors,
    time: time,
    lightPosition: sky.lightPosition,
    round: layerRound,
  });
}

// Draws the sky and the scenes on their layers again, and puts them on the screen.
function drawFrame() {
  const now = getPageTime();
  const time = performance.now() / 1000;
  const sky = getSkyState(now);
  layerRound++;
  lastLayerTime = time;
  drawOnLayer(skyLayer, () => drawSkyLayer(sky, time));
  putWorldOnScreen(now, time, sky);
}

// Runs once for every frame of the screen, about 60 times per second. The scene moves only
// FRAMES_PER_SECOND times per second, to save power. While the camera moves, the finished layers
// are put together in every screen frame, so the slide looks smooth.
function onScreenFrame() {
  const time = performance.now() / 1000;
  if (time - lastLayerTime >= 1 / FRAMES_PER_SECOND) {
    drawFrame();
  } else if (isCameraMoving()) {
    const now = getPageTime();
    putWorldOnScreen(now, time, getSkyState(now));
  }
  requestAnimationFrame(onScreenFrame);
}

askForRealLocation();
requestAnimationFrame(onScreenFrame);
