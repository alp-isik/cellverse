// Starts the background: it draws the sky and the world 12 times per second.
// The season comes from season.js, the time of day from time.js and sun.js.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// Add ?demo for a panel to click through them.

const FRAMES_PER_SECOND = 12;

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
  if (isEditMode()) {
    drawEditBoxes();
  }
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
