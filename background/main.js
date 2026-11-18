// Picks the season and the time of day, and draws the background 12 times per second.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// Add ?demo for a panel to click through them.

const FRAMES_PER_SECOND = 12;

const SCENES = {
  spring: { colors: SPRING_COLORS, draw: drawSpring },
  summer: { colors: SUMMER_COLORS, draw: drawSummer },
  autumn: { colors: AUTUMN_COLORS, draw: drawAutumn },
  winter: { colors: WINTER_COLORS, draw: drawWinter },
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

// When the season changes, the old scene fades out over the new one in this many seconds.
const SEASON_FADE_SECONDS = 1.5;

// Holds a picture of the last frame of the old season while it fades out.
const fadeCanvas = document.createElement("canvas");
fadeCanvas.width = WIDTH * PIXELS_PER_STEP;
fadeCanvas.height = HEIGHT * PIXELS_PER_STEP;
const fadeCtx = fadeCanvas.getContext("2d");

let previousSeason = null;
let seasonFadeStartTime = null;

// Call this before the new frame is drawn, while the canvas still shows the old season.
function startSeasonFade(time) {
  fadeCtx.clearRect(0, 0, fadeCanvas.width, fadeCanvas.height);
  fadeCtx.drawImage(canvas, 0, 0);
  seasonFadeStartTime = time;
}

// Draws the picture of the old season on top, less visible each frame, until it is gone.
function drawSeasonFade(time) {
  if (seasonFadeStartTime === null) {
    return;
  }

  const fadeProgress = (time - seasonFadeStartTime) / SEASON_FADE_SECONDS;
  if (fadeProgress >= 1) {
    seasonFadeStartTime = null;
    return;
  }

  ctx.globalAlpha = 1 - fadeProgress;
  // The picture has full canvas pixels, so fit it to the grid size.
  ctx.drawImage(fadeCanvas, 0, 0, WIDTH, HEIGHT);
  ctx.globalAlpha = 1;
}

function drawFrame() {
  const now = getPageTime();
  const time = performance.now() / 1000;
  const hour = getCurrentHour(now);
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  const skyColors = getSkyColors(hour, sunTimes);
  const lightPosition = getSkyLightPosition(hour, sunTimes);
  const season = getSeason(now);
  const scene = SCENES[season];
  const groundColors = tintColors(scene.colors, skyColors.tint, skyColors.tintAmount);

  if (previousSeason !== null && season !== previousSeason) {
    startSeasonFade(time);
  }
  previousSeason = season;

  drawSky(skyColors);
  if (skyColors.starBrightness > 0) {
    drawStars(time, skyColors.starBrightness);
  }
  if (isSunUp(hour, sunTimes)) {
    drawSun(skyColors, lightPosition);
  } else {
    drawMoon(lightPosition);
  }
  drawClouds(skyColors, time);
  drawBirds(skyColors, time);
  scene.draw(groundColors, time, { colors: skyColors, lightPosition: lightPosition });
  drawSeasonFade(time);
}

askForRealLocation();
drawFrame();
setInterval(drawFrame, 1000 / FRAMES_PER_SECOND);
