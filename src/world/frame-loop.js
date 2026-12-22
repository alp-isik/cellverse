// Starts the background: it draws the sky and the world 30 or 60 times per second (see frame-rate.js).
// The season comes from season.js, the time of day from time.js and sun.js, the place from place.js.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// The menu clicks through them (see ui/menu/world-tab.js).

import {
  getCurrentHour,
  getPageSpeed,
  getPageTime,
  getWorldSeconds,
  startAtTestHour,
} from "../core/time.js";
import { prepareWhenIdle } from "../core/idle.js";
import { getTestValue } from "../core/test-values.js";
import { getFramesPerSecond } from "./frame-rate.js";
import {
  HEIGHT,
  HORIZON_Y,
  PIXELS_PER_STEP,
  VIEW_TOP,
  WIDTH,
  ctx,
  drawOnLayer,
  setLandVariant,
  toFinePixel,
} from "./drawing/canvas.js";
import { getPlaceInPicture, getPlaceSunTimes, getSkyLightPosition, isSunUp } from "./sky/sun.js";
import { askForRealLocation, place } from "../place/place.js";
import { getPlaceKey } from "../core/place-cache.js";
import { drawSky, drawSun, getSkyColors } from "./sky/sky-colors.js";
import { drawBirds } from "./life/birds.js";
import { dimLightBehindClouds, drawClouds, drawWeatherClouds } from "./sky/clouds.js";
import { drawShootingStar, drawStars } from "./sky/stars.js";
import { getMoon } from "./sky/almanac.js";
import { addMoonToSky, drawMoon, getMoonPlace, getMoonStrength } from "./sky/moon.js";
import { getAuroraStrength } from "./sky/aurora.js";
import { drawNorthernLights } from "./sky/northern-lights.js";
import { getPlaceBeachTrees, getSeason } from "./season.js";
import { setBeachTrees } from "./scenes/summer/summer.js";
import { getLandAt, getMountainShare, getWaterKind } from "../place/land.js";
import { getOpenSeaAt } from "../place/waves.js";
import { isClimateFileRead } from "../place/climate.js";
import { setPlaceMountainShare } from "./land/mountains.js";
import { setPlaceWaterKind } from "./land/water.js";
import { isBigCity } from "./city/skyline.js";
import { getFarmStyleName } from "./land/farms.js";
import {
  getSceneInView,
  getSceneOfSeason,
  getSeasonNearCamera,
  getSeasonShareInView,
  isCameraMoving,
  pauseTourFromAddress,
  updateCamera,
} from "./camera.js";
import { drawWorld, skyLayer } from "./world-view.js";
import { isWeatherKnown, startWeather } from "./weather/weather.js";
import {
  addWeatherToSky,
  drawWeatherInFront,
  getVisibleStarBrightness,
} from "./weather/weather-in-scene.js";
import { drawLightningBolt } from "./weather/thunder.js";
import { drawForegroundFrame } from "./foreground/foreground-frame.js";
import { drawBalloons } from "./city/balloons.js";
import { getLook, setFrameMs, showLook } from "../ui/look.js";
import { isPlainPixels } from "../ui/look-settings.js";
import { showSceneName } from "../ui/scene-name.js";
import { updateShade } from "../ui/title-shade.js";
import {
  drawGlobe,
  getCameraTiltSteps,
  getGlobeShareOnScreen,
  isGlobeMoving,
  isGlobeShown,
  isGlobeWaitOver,
  isGlobeWaitingForScene,
  isGlobeZooming,
  startGlobeZoom,
  updateGlobeTransition,
} from "./globe/globe.js";
import { hidePaintedGlobe, isPaintedGlobeFine } from "./globe/painted-globe.js";
import {
  drawPainted,
  hasPaintedFailed,
  hidePainted,
  isPaintedReady,
} from "../painted/painted-pictures.js";
import { getPaintedScene } from "../painted/painted-scenes.js";
import { getPaintedState } from "../painted/painted-state.js";
import { playSound } from "../painted/sound.js";
import { fadeDrawnPicture, hasShownScene, isPictureChanging, showKind } from "./picture-change.js";
import { clearOverPainting, noteSkyStandsIn } from "./sky-stand-in.js";
import { isDraggingGlobe } from "../ui/globe-drag.js";
import { placeCityButtons } from "../ui/globe-city-buttons.js";

// How long a drawing takes, on average over the last drawings, in ms.
let averageDrawingMs = 0;

// Counts how often the layers were drawn. A scene layer that is not from this round is drawn again.
let layerRound = 0;
let lastLayerTime = -Infinity;
// True while the light, the weather or the season of a painted view goes softly to a new one.
let isPaintedChanging = false;

// The hour, the sun times, the moon, the sky colors, where the sun or moon is, and the seasons
// of the sky (see getSeasonShareInView in camera.js),
// for the page time now. time is the world clock, for the clouds that pass in front of the light.
function getSkyState(now, time) {
  const hour = getCurrentHour(now);
  const sunTimes = getPlaceSunTimes(now);
  const moon = getMoon(now);
  const moonPlace = getMoonPlace(hour, sunTimes, moon);
  const isSun = isSunUp(hour, sunTimes);
  const moonStrength = getMoonStrength(moon.phase, moonPlace.height);
  const skyColors = addMoonToSky(getSkyColors(hour, sunTimes), moonStrength, isSun);
  const { x, y } = getPlaceInPicture(moonPlace, sunTimes.latitude);
  const moonPosition = { x: Math.round(x), y: Math.round(y) };
  const lightPosition = isSun ? getSkyLightPosition(hour, sunTimes) : moonPosition;
  return {
    hour: hour,
    sunTimes: sunTimes,
    moon: moon,
    // null while it is under the horizon.
    moonPosition: moonPlace.isUp ? moonPosition : null,
    // The parts of the sky that belong to a season follow the camera, not the date (see camera.js).
    birdSeason: getSeasonNearCamera(now),
    winterShare: getSeasonShareInView("winter", now),
    skyColors: dimLightBehindClouds(addWeatherToSky(skyColors), lightPosition, isSun, time),
    lightPosition: lightPosition,
  };
}

function drawSkyLayer(sky, time) {
  drawSky(sky.skyColors);
  const starBrightness = getVisibleStarBrightness(sky.skyColors);
  if (starBrightness > 0) {
    drawStars(time, starBrightness);
    drawShootingStar(time, starBrightness);
  }
  // On winter nights near the poles, the northern lights. Clouds hide them like the stars.
  const aurora = sky.winterShare * getAuroraStrength(getPageTime(), place);
  if (aurora > 0 && starBrightness > 0) {
    drawNorthernLights(time, starBrightness * aurora);
  }
  // Under a full cloud cover, the sun and the moon are hidden. Fewer clouds dim them, and fog makes
  // them a pale disc (see weather-in-scene.js).
  if (sky.skyColors.isLightHidden !== true) {
    ctx.globalAlpha = sky.skyColors.lightVisibility;
    if (isSunUp(sky.hour, sky.sunTimes)) {
      drawSun(sky.skyColors, sky.lightPosition);
    } else if (sky.moonPosition !== null) {
      drawMoon(sky.moonPosition, sky.moon.phase);
    }
    ctx.globalAlpha = 1;
  }
  drawClouds(sky.skyColors, time);
  drawWeatherClouds(sky.skyColors, time);
  drawLightningBolt(time);
  drawBirds(sky.skyColors, time, sky.birdSeason);
  // In Cappadocia, hot-air balloons at sunrise.
  drawBalloons(sky, time);
}

// The scene the camera shows is a painted one (see src/painted/): it is drawn on its own canvas, under the drawn world.
// While its art is on its way, only the sky of the hour shows. When the art does not load, the drawn scene does.
// isWaiting: the facts of the place are not in yet.
function drawPaintedWorld(painted, sky, { time, realTime, isWaiting }) {
  const isGlobeFull = getGlobeShareOnScreen() >= 1;
  if (isWaiting || !isPaintedReady(painted.view)) {
    if (hasShownScene() && getGlobeShareOnScreen() === 0) {
      // The last picture stays until the next one is there, but it is not the one of this place.
      showSceneName(null);
      return;
    }
    noteSkyStandsIn();
    drawSky(sky.skyColors);
    ctx.fillStyle = sky.skyColors.bands.at(-1);
    ctx.fillRect(0, HORIZON_Y, WIDTH, HEIGHT - HORIZON_Y);
    drawGlobeOver();
    showSceneName(null);
    showPicture("sky");
    return;
  }
  const isPlain = isPlainPixels(getLook());
  showKind("painted", realTime, isPlain && !isGlobeFull);
  const state = getPaintedState(painted, sky, time, isGlobeFull);
  isPaintedChanging = state.isChanging;
  const picture = drawPainted(painted.view, state, {
    isWhole: !isPlain,
    tiltUnits: getCameraTiltSteps() * PIXELS_PER_STEP,
    isAtOnce: isGlobeFull,
  });
  // The last drawn picture still lies over it, and fades.
  if (isPictureChanging()) {
    fadeDrawnPicture(realTime);
  } else {
    clearOverPainting(realTime, getGlobeShareOnScreen() > 0);
  }
  drawGlobeOver();
  // On the way from or to the globe, the name waits until the globe is gone.
  showSceneName(getGlobeShareOnScreen() > 0 ? null : painted.view);
  showPicture(`painted ${painted.view.id}`, picture);
  playSound(state, picture.info);
}

// The facts of a place come in a moment after the page opens, or after the place changes. A painted picture waits for
// them, but not for long: without them, the view and the season are a guess. The weather comes from another host, so the wait
// for it is shorter.
const WAIT_FOR_FACTS_SECONDS = 4;
const WAIT_FOR_WEATHER_SECONDS = 2;
let waiting = { placeKey: "", since: 0 };

function isWaitingForFacts(realTime) {
  const placeKey = getPlaceKey(place.latitude, place.longitude);
  if (placeKey !== waiting.placeKey) {
    waiting = { placeKey, since: realTime };
  }
  const waited = realTime - waiting.since;
  if (!arePlaceFactsRead()) {
    return waited < WAIT_FOR_FACTS_SECONDS;
  }
  return !isWeatherKnown() && waited < WAIT_FOR_WEATHER_SECONDS;
}

// Moves the camera to where it is now, and puts the layers on the screen (see camera.js and
// world-view.js). Last, it shows the finished scene in the picked display mode (see showPicture). time is
// the world clock, for all that moves in the world. The camera is the viewer, so it moves on the real
// seconds (realTime).
function putWorldOnScreen(now, time, realTime, sky) {
  const cameraPosition = updateCamera(getSeason(now), realTime);
  // The screen shows the world from row VIEW_TOP down (see canvas.js), so the world moves up by
  // VIEW_TOP. On the way between the globe and the scene, the camera looks up at the sky (see
  // globe-transition.js): the sky and the land move down together, and the top band of the sky goes
  // on above them.
  const tiltY = toFinePixel(getCameraTiltSteps());
  const worldTopY = tiltY - VIEW_TOP;
  if (worldTopY > 0) {
    ctx.fillStyle = sky.skyColors.bands[0];
    ctx.fillRect(0, 0, WIDTH, worldTopY);
  }
  ctx.save();
  ctx.translate(0, worldTopY);
  drawWorld(cameraPosition, {
    skyColors: sky.skyColors,
    time: time,
    lightPosition: sky.lightPosition,
    round: layerRound,
  });
  ctx.restore();
  // The rain and the snow fall in front of the camera, so they do not move with it.
  drawWeatherInFront(sky.skyColors, time);
  // The dark plants close to the camera frame the scene, in front of the rain (see foreground-frame.js).
  drawForegroundFrame(cameraPosition, sky, tiltY);
  // A painted view that shows no more stays under the drawn picture until that one is full.
  showKind("drawn", realTime, isPlainPixels(getLook()) && getGlobeShareOnScreen() === 0);
  if (isPictureChanging()) {
    fadeDrawnPicture(realTime);
  } else {
    hidePainted();
  }
  drawGlobeOver();
  showSceneName(null);
  showPicture("drawn");
  isPaintedChanging = false;
  playSound(null);
}

// The last step of a frame: the picked display mode, and the color of the title, which reads the finished picture.
// kind: "globe", "drawn", "sky" or "painted" and the id of the view. painted: the painted view that shows (see drawPainted), or null.
// globeCanvas: the painted globe over all of them, or null.
function showPicture(kind, painted = null, globeCanvas = null) {
  const cells = showLook(painted);
  // After a jump in time the picture is another one too.
  const halfHour = Math.round(getCurrentHour(getPageTime()) * 2);
  updateShade(painted?.canvas ?? null, globeCanvas ?? cells, kind + " " + halfHour);
}

// While the globe and the scene fade into each other, the globe shows over the scene, partly
// see-through. The display mode converts both together (showLook).
function drawGlobeOver() {
  const globeShare = getGlobeShareOnScreen();
  if (globeShare > 0) {
    drawGlobe(getPageTime(), globeShare, isPlainPixels(getLook()));
    placeCityButtons();
  } else {
    hidePaintedGlobe();
  }
}

// Fits the land to the shown place: low hills on flat land, the full mountains where it is steep, the
// water it really has (see water.js) and the trees of its beach (see summer.js). The land facts
// and the climate come in a moment after the place changes (see land.js and climate.js), so this runs
// every frame. The land variant is part of the cache key, so the cached land is drawn again when the
// land changes. The beach trees change the summer colors, which are part of the key too.
function showLandOfPlace() {
  const land = getLandAt(place.latitude, place.longitude);
  const mountainShare = getMountainShare(land);
  const waterKind = getWaterKind(land, isBigCity(place.city));
  setPlaceMountainShare(mountainShare);
  setPlaceWaterKind(waterKind);
  setBeachTrees(getPlaceBeachTrees());
  setLandVariant(
    "mountains " + mountainShare + " water " + waterKind + " farms " + getFarmStyleName(),
  );
}

// True when the land and the climate of the place, and by the sea its waves, are read from the files of the page. The live services (the weather,
// the OpenStreetMap water) can take seconds, so they do not count. The first call for a new place starts reading its
// files.
function arePlaceFactsRead() {
  const land = getLandAt(place.latitude, place.longitude);
  if (land === null) {
    return false;
  }
  const isSea = getWaterKind(land, isBigCity(place.city)) === "sea";
  if (isSea && getOpenSeaAt(place.latitude, place.longitude) === null) {
    return false;
  }
  return isClimateFileRead(place.latitude, place.longitude);
}

// True when the scene of the place can be drawn: its facts are in, and the art of its painted view, if it has one.
function isSceneOfPlaceReady() {
  if (!arePlaceFactsRead() || isWaitingForFacts(performance.now() / 1000)) {
    return false;
  }
  const painted = getPaintedScene(getSceneOfSeason(getSeason(getPageTime())));
  if (painted !== null && !isPaintedReady(painted.view) && !hasPaintedFailed(painted.view)) {
    return false;
  }
  return true;
}

// While the globe shows and has all its maps, the scene of the place loads under it, so the way there finds it.
const PREPARE_EVERY_SECONDS = 1;
let lastPreparedAt = -Infinity;

function prepareSceneOfPlace(realTime) {
  if (isPaintedGlobeFine() && realTime - lastPreparedAt > PREPARE_EVERY_SECONDS) {
    lastPreparedAt = realTime;
    prepareWhenIdle(isSceneOfPlaceReady);
  }
}

// Draws the sky and the scenes on their layers again, and puts them on the screen. In the Globe view
// it draws the globe instead (see globe.js), and on the way between them both.
export function drawFrame() {
  updateGlobeTransition();
  // The way into a place waits on the still globe until the facts of the place are in. Then the scene
  // is drawn once under the globe, which still covers the whole screen. The first drawing of a place
  // is slow (it builds the land and the caches), so it comes here, where nothing moves, and not in the
  // middle of the zoom.
  if (isGlobeWaitingForScene() && (isSceneOfPlaceReady() || isGlobeWaitOver())) {
    drawScene();
    startGlobeZoom();
    return;
  }
  if (getGlobeShareOnScreen() >= 1) {
    lastLayerTime = performance.now() / 1000;
    hidePainted();
    const globeCanvas = drawGlobe(getPageTime(), 1, isPlainPixels(getLook()));
    placeCityButtons();
    showSceneName(null);
    showPicture("globe", null, globeCanvas);
    prepareSceneOfPlace(lastLayerTime);
    playSound(null);
    return;
  }
  drawScene();
}

// Draws the scene, with the globe over it while it shows (see putWorldOnScreen).
function drawScene() {
  showLandOfPlace();
  const now = getPageTime();
  const time = getWorldSeconds();
  const realTime = performance.now() / 1000;
  const sky = getSkyState(now, time);
  lastLayerTime = realTime;
  updateCamera(getSeason(now), realTime);
  // The wait comes first: a question for a view starts to load its art, and a guess can be the wrong view.
  const isWaiting = getTestValue("painted") !== "off" && isWaitingForFacts(realTime);
  const painted = isWaiting ? null : getPaintedScene(getSceneInView());
  if (isWaiting || (painted !== null && !hasPaintedFailed(painted.view))) {
    drawPaintedWorld(painted, sky, { time, realTime, isWaiting });
    return;
  }
  layerRound++;
  drawOnLayer(skyLayer, () => drawSkyLayer(sky, time));
  putWorldOnScreen(now, time, realTime, sky);
}

// Runs once for every frame of the screen, about 60 times per second. The scene is drawn 30 or 60 times
// per second (see frame-rate.js): 60 while the camera moves, so the reflection on the water stays under
// the sun or moon, and while the day runs faster than the real time, so the sky moves smoothly. On the
// way between the globe and the scene it is 60 also on a slow device. On a faster screen, the finished
// layers are put together in the frames between, so a slide stays smooth. The way between the globe
// and the scene draws whole frames only, because the globe goes over the layers.
function onScreenFrame() {
  // Ask for the next frame first. If this drawing stops on an error, the next frame still comes,
  // so the scene does not freeze while the clock goes on.
  requestAnimationFrame(onScreenFrame);
  const realTime = performance.now() / 1000;
  const isTransition = isGlobeZooming();
  const isSceneMoving = isCameraMoving() || isPaintedChanging;
  const isViewMoving = isGlobeMoving() || (isGlobeShown() ? isDraggingGlobe() : isSceneMoving);
  const framesPerSecond = getFramesPerSecond(
    isViewMoving,
    getPageSpeed(),
    averageDrawingMs,
    isTransition,
  );
  // 0.9 leaves room for screen frames that come a little early, so a 60 Hz screen does not skip
  // every other drawing.
  if (realTime - lastLayerTime >= 0.9 / framesPerSecond) {
    const drawingStart = performance.now();
    drawFrame();
    // Each new drawing counts for a tenth of the average, so one slow drawing does not change much.
    averageDrawingMs = averageDrawingMs * 0.9 + (performance.now() - drawingStart) * 0.1;
    setFrameMs(averageDrawingMs);
  } else if (isCameraMoving() && !isGlobeShown() && !isTransition) {
    const now = getPageTime();
    const time = getWorldSeconds();
    putWorldOnScreen(now, time, realTime, getSkyState(now, time));
  }
}

askForRealLocation();
startAtTestHour();
startWeather();
pauseTourFromAddress();
requestAnimationFrame(onScreenFrame);
