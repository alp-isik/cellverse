// Starts the picture: it draws the painting of the place, or the globe, 30 or 60 times per second (see frame-rate.js).
// The season comes from season.js, the time of day from time.js and sun.js, the place from place.js, and the painting from
// painted/painted-scenes.js.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// The menu clicks through them (see ui/menu/season-row.js).

import {
  getCurrentHour,
  getPageSpeed,
  getPageTime,
  getWorldSeconds,
  startAtTestHour,
} from "../core/time.js";
import { prepareWhenIdle } from "../core/idle.js";
import { getFramesPerSecond } from "./frame-rate.js";
import { PIXELS_PER_STEP } from "./drawing/canvas.js";
import { getPlaceSunTimes } from "./sky/sun.js";
import { askForRealLocation, isBigCity, place } from "../place/place.js";
import { getPlaceKey } from "../core/place-cache.js";
import { drawPlainSky, getSkyColors } from "./sky/sky-colors.js";
import { getMoon } from "./sky/almanac.js";
import { getSeason } from "./season.js";
import { getLandAt, getWaterKind } from "../place/land.js";
import { getOpenSeaAt } from "../place/waves.js";
import { isClimateFileRead } from "../place/climate.js";
import { setPlaceWaterKind } from "./land/water.js";
import { getSceneInView, getSceneOfSeason, pauseTourFromAddress, updateCamera } from "./camera.js";
import { getWeatherLook, isWeatherKnown, startWeather } from "./weather/weather.js";
import { showNoPictureNote } from "../ui/no-picture-note.js";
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
  canDrawPictures,
  drawPainted,
  hasPaintedFailed,
  hidePainted,
  isPaintedReady,
  isPaintingOnPage,
  isWithoutPictures,
} from "../painted/painted-pictures.js";
import { getPaintedScene } from "../painted/painted-scenes.js";
import { getPaintedState } from "../painted/painted-state.js";
import { playSound } from "../painted/sound.js";
import { clearOverPainting, noteSkyStandsIn } from "./sky-stand-in.js";
import { isDraggingGlobe } from "../ui/globe-drag.js";
import { placeCityButtons } from "../ui/globe-city-buttons.js";

// How long a drawing takes, on average over the last drawings, in ms.
let averageDrawingMs = 0;
let lastDrawTime = -Infinity;
// True while the light, the weather or the season of a painting goes softly to a new one.
let isPictureChanging = false;

// The hour, the sun times and the moon for the page time now.
function getSkyState(now) {
  return { hour: getCurrentHour(now), sunTimes: getPlaceSunTimes(now), moon: getMoon(now) };
}

// Draws the painting of the scene (see getPaintedScene). It has its own canvas under #background, so that one gets clear.
function drawPainting(painted, sky) {
  const isGlobeFull = getGlobeShareOnScreen() >= 1;
  const state = getPaintedState(painted, sky, getWorldSeconds(), isGlobeFull);
  isPictureChanging = state.isChanging;
  const picture = drawPainted(painted.view, state, {
    tiltUnits: getCameraTiltSteps() * PIXELS_PER_STEP,
    isAtOnce: isGlobeFull,
    isLeaving: painted.isLeaving,
  });
  clearOverPainting(performance.now() / 1000, getGlobeShareOnScreen() > 0);
  drawGlobeOver();
  // On the way from or to the globe, the name waits until the globe is gone.
  showSceneName(getGlobeShareOnScreen() > 0 ? null : painted.view);
  if (picture !== null) {
    followPicture(`painted ${painted.view.id}`, picture.canvas);
    playSound(state, picture.info);
  }
}

// While the painting is on its way, and when it cannot come: only the light of the hour over a dark horizon.
function drawPlaceWithoutPainting({ hour, sunTimes }) {
  isPictureChanging = false;
  hidePainted();
  noteSkyStandsIn();
  drawPlainSky(getSkyColors(hour, sunTimes), getWeatherLook().cloudCover);
  drawGlobeOver();
  showSceneName(null);
  followPicture("sky");
  playSound(null);
}

// The facts of a place come in a moment after the page opens, or after the place changes. The painting waits for
// them, but not for long: without them, the view and the season are a guess. The weather comes from another host, so the wait
// for it is shorter. Without a network no fact can come, so then there is no guess, and the wait starts when the network is back.
const WAIT_FOR_FACTS_SECONDS = 4;
const WAIT_FOR_WEATHER_SECONDS = 2;
let waiting = { placeKey: "", since: 0, isOffline: false };

function isWaitingForFacts(realTime) {
  const placeKey = getPlaceKey(place.latitude, place.longitude);
  if (placeKey !== waiting.placeKey) {
    waiting = { placeKey, since: realTime, isOffline: false };
  }
  const areFactsRead = arePlaceFactsRead();
  waiting.isOffline = !areFactsRead && !navigator.onLine;
  if (waiting.isOffline) {
    waiting.since = realTime;
  }
  const waited = realTime - waiting.since;
  if (!areFactsRead) {
    return waited < WAIT_FOR_FACTS_SECONDS;
  }
  return !isWeatherKnown() && waited < WAIT_FOR_WEATHER_SECONDS;
}

// The last step of a frame: the color of the title and its shade, which read the finished picture.
// kind: "globe", "sky", or "painted" and the id of the view. paintedCanvas: the painting that shows, or null. globeCanvas: the
// painted globe over all of them, or null.
function followPicture(kind, paintedCanvas = null, globeCanvas = null) {
  // After a jump in time the picture is another one too.
  const halfHour = Math.round(getCurrentHour(getPageTime()) * 2);
  updateShade(paintedCanvas, globeCanvas, kind + " " + halfHour);
}

// While the globe and the scene fade into each other, the globe shows over the scene, partly
// see-through.
function drawGlobeOver() {
  const globeShare = getGlobeShareOnScreen();
  if (globeShare > 0) {
    drawGlobe(getPageTime(), globeShare);
    placeCityButtons();
  } else {
    hidePaintedGlobe();
  }
}

// The water of the shown place. The land facts come in a moment after the place changes (see land.js), so this runs every frame.
function followWaterOfPlace() {
  const land = getLandAt(place.latitude, place.longitude);
  setPlaceWaterKind(getWaterKind(land, isBigCity(place.city)));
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

// True when the scene of the place can be drawn: its facts are in, and the art of its painting, or that art cannot come.
function isSceneOfPlaceReady() {
  if (!arePlaceFactsRead() || isWaitingForFacts(performance.now() / 1000)) {
    return false;
  }
  if (!canDrawPictures()) {
    return true;
  }
  const { view } = getPaintedScene(getSceneOfSeason(getSeason(getPageTime())));
  return isPaintedReady(view) || hasPaintedFailed(view);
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

// Draws the picture: the painting of the place, in the Globe view the globe (see globe.js), and on the way between them both.
export function drawFrame() {
  updateGlobeTransition();
  // The way into a place waits on the still globe until the facts of the place are in. Then the scene
  // is drawn once under the globe, which still covers the whole screen. The first drawing of a place
  // is slow, so it comes here, where nothing moves, and not in the middle of the zoom.
  if (isGlobeWaitingForScene() && (isSceneOfPlaceReady() || isGlobeWaitOver())) {
    drawScene();
    startGlobeZoom();
    return;
  }
  if (getGlobeShareOnScreen() >= 1) {
    lastDrawTime = performance.now() / 1000;
    hidePainted();
    const globeCanvas = drawGlobe(getPageTime());
    placeCityButtons();
    showSceneName(null);
    followPicture("globe", null, globeCanvas);
    prepareSceneOfPlace(lastDrawTime);
    playSound(null);
    return;
  }
  drawScene();
}

// Draws the scene, with the globe over it while it shows.
function drawScene() {
  followWaterOfPlace();
  const now = getPageTime();
  const realTime = performance.now() / 1000;
  lastDrawTime = realTime;
  updateCamera(getSeason(now), realTime);
  const sky = getSkyState(now);
  showNoPictureNote(isWithoutPictures());
  if (!canDrawPictures()) {
    drawPlaceWithoutPainting(sky);
    return;
  }
  // The wait comes first: a question for a view starts to load its art, and a guess can be the wrong view.
  const painted = isWaitingForFacts(realTime) ? null : getPaintedScene(getSceneInView());
  // The question for a view also loads the rest of its art, and one that is leaving needs none.
  if (painted !== null && (painted.isLeaving || isPaintedReady(painted.view))) {
    drawPainting(painted, sky);
    return;
  }
  const hasFailed = painted !== null && hasPaintedFailed(painted.view);
  if (!isPaintingOnPage() || hasFailed || waiting.isOffline || getGlobeShareOnScreen() > 0) {
    drawPlaceWithoutPainting(sky);
  } else {
    // The last picture stays until the next one is there, but it is not the one of this place.
    showSceneName(null);
  }
}

// Runs once for every frame of the screen, about 60 times per second. The picture is drawn 30 or 60 times
// per second (see frame-rate.js): 60 while something moves fast, and while the day runs faster than the real time, so the sky
// moves smoothly. On the way between the globe and the scene it is 60 also on a slow device.
function onScreenFrame() {
  // Ask for the next frame first. If this drawing stops on an error, the next frame still comes,
  // so the scene does not freeze while the clock goes on.
  requestAnimationFrame(onScreenFrame);
  const realTime = performance.now() / 1000;
  const isViewMoving = isGlobeMoving() || (isGlobeShown() ? isDraggingGlobe() : isPictureChanging);
  const framesPerSecond = getFramesPerSecond(
    isViewMoving,
    getPageSpeed(),
    averageDrawingMs,
    isGlobeZooming(),
  );
  // 0.9 leaves room for screen frames that come a little early, so a 60 Hz screen does not skip
  // every other drawing.
  if (realTime - lastDrawTime >= 0.9 / framesPerSecond) {
    const drawingStart = performance.now();
    drawFrame();
    // Each new drawing counts for a tenth of the average, so one slow drawing does not change much.
    averageDrawingMs = averageDrawingMs * 0.9 + (performance.now() - drawingStart) * 0.1;
  }
}

askForRealLocation();
startAtTestHour();
startWeather();
pauseTourFromAddress();
requestAnimationFrame(onScreenFrame);
