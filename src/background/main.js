// Starts the background: it draws the sky and the world 30 times per second.
// The season comes from season.js, the time of day from time.js and sun.js.
// For testing, add ?season=winter or ?hour=23 (or both) to the address.
// The panel under the clock clicks through them (see ui/demo.js).

import { getCurrentHour, getPageTime, getWorldSeconds } from "../core/time.js";
import { ctx, drawOnLayer, setLandVariant } from "./drawing/canvas.js";
import {
  askForRealLocation,
  getSkyLightPosition,
  getSunDate,
  getSunTimes,
  isSunUp,
  place,
} from "./sky/sun.js";
import {
  drawBirds,
  drawClouds,
  drawShootingStar,
  drawSky,
  drawStars,
  drawSun,
  dimLightBehindClouds,
  drawWeatherClouds,
  getSkyColors,
} from "./sky/sky.js";
import { addMoonToSky, drawMoon, getMoonPhase } from "./sky/moon.js";
import { drawNorthernLights, isAuroraPlace } from "./sky/northern-lights.js";
import { getPlaceBeachTrees, getSeason } from "./world/season.js";
import { setBeachTrees } from "./seasons/summer.js";
import { getLandAt, getMountainShare, getWaterKind } from "./world/land.js";
import { setPlaceMountainShare } from "./drawing/landscape.js";
import { setPlaceWaterKind } from "./drawing/water-kinds.js";
import { isBigCity } from "./places/skyline.js";
import { getFarmStyleName } from "./places/farms.js";
import { drawWorld, isCameraMoving, skyLayer, updateCamera } from "./world/camera.js";
import {
  addWeatherToSky,
  drawWeatherInFront,
  getVisibleStarBrightness,
  startWeather,
} from "./weather/weather.js";
import { drawLightningBolt } from "./weather/thunder.js";
import { drawBalloons } from "./places/balloons.js";
import { drawEditBoxes, isEditMode } from "../ui/edit.js";
import { setFrameMs, showLook } from "../ui/look.js";

const FRAMES_PER_SECOND = 30;
const MOVING_FRAMES_PER_SECOND = 60;
// On a slow device, where a drawing takes longer than SLOW_DRAWING_MS on average, the camera moves
// at SLOW_MOVING_FRAMES_PER_SECOND, so a slide stays even and does not stutter.
const SLOW_DRAWING_MS = 12;
const SLOW_MOVING_FRAMES_PER_SECOND = 30;
// How long a drawing takes, on average over the last drawings, in ms.
let averageDrawingMs = 0;

// Counts how often the layers were drawn. A scene layer that is not from this round is drawn again.
let layerRound = 0;
let lastLayerTime = -Infinity;

// The hour, the sun times, the moon phase, the season, the sky colors and where the sun or moon is,
// for the page time now. time is the world clock, for the clouds that pass in front of the light.
function getSkyState(now, time) {
  const hour = getCurrentHour(now);
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  const moonPhase = getMoonPhase(now);
  const isSun = isSunUp(hour, sunTimes);
  const skyColors = addMoonToSky(getSkyColors(hour, sunTimes), moonPhase, isSun);
  const lightPosition = getSkyLightPosition(hour, sunTimes);
  return {
    hour: hour,
    sunTimes: sunTimes,
    moonPhase: moonPhase,
    season: getSeason(now),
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
  if (sky.season === "winter" && starBrightness > 0 && isAuroraPlace(place.latitude)) {
    drawNorthernLights(time, starBrightness);
  }
  // Under a full cloud cover, the sun and the moon are hidden. Fewer clouds dim them, and fog makes
  // them a pale disc (see weather.js).
  if (sky.skyColors.isLightHidden !== true) {
    ctx.globalAlpha = sky.skyColors.lightVisibility;
    if (isSunUp(sky.hour, sky.sunTimes)) {
      drawSun(sky.skyColors, sky.lightPosition);
    } else {
      drawMoon(sky.lightPosition, sky.moonPhase);
    }
    ctx.globalAlpha = 1;
  }
  drawClouds(sky.skyColors, time);
  drawWeatherClouds(sky.skyColors, time);
  drawLightningBolt(time);
  drawBirds(sky.skyColors, time, sky.season);
  // In Cappadocia, hot-air balloons at sunrise.
  drawBalloons(sky, time);
}

// Moves the camera to where it is now, and puts the layers on the screen (see camera.js). Last, it
// shows the finished scene in the picked display mode (see look.js). time is the world clock, for all
// that moves in the world. The camera is the viewer, so it moves on the real seconds (realTime).
function putWorldOnScreen(now, time, realTime, sky) {
  const cameraPosition = updateCamera(getSeason(now), realTime);
  drawWorld(cameraPosition, {
    skyColors: sky.skyColors,
    time: time,
    lightPosition: sky.lightPosition,
    round: layerRound,
  });
  drawWeatherInFront(sky.skyColors, time);
  if (isEditMode()) {
    drawEditBoxes();
  }
  showLook(isEditMode());
}

// Fits the land to the shown place: low hills on flat land, the full mountains where it is steep, the
// water it really has (see water-kinds.js) and the trees of its beach (see summer.js). The land facts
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

// Draws the sky and the scenes on their layers again, and puts them on the screen.
export function drawFrame() {
  showLandOfPlace();
  const now = getPageTime();
  const time = getWorldSeconds();
  const realTime = performance.now() / 1000;
  const sky = getSkyState(now, time);
  layerRound++;
  lastLayerTime = realTime;
  drawOnLayer(skyLayer, () => drawSkyLayer(sky, time));
  putWorldOnScreen(now, time, realTime, sky);
}

// Runs once for every frame of the screen, about 60 times per second. The scene moves only
// FRAMES_PER_SECOND times per second, to save power. While the camera moves, the layers are drawn
// MOVING_FRAMES_PER_SECOND times per second, so the reflection on the water stays under the sun
// or moon. On a faster screen, the finished layers are put together in the frames between, so the
// slide stays smooth.
function onScreenFrame() {
  // Ask for the next frame first. If this drawing stops on an error, the next frame still comes,
  // so the scene does not freeze while the clock goes on.
  requestAnimationFrame(onScreenFrame);
  const realTime = performance.now() / 1000;
  let framesPerSecond = FRAMES_PER_SECOND;
  if (isCameraMoving()) {
    framesPerSecond = MOVING_FRAMES_PER_SECOND;
    if (averageDrawingMs > SLOW_DRAWING_MS) {
      framesPerSecond = SLOW_MOVING_FRAMES_PER_SECOND;
    }
  }
  // 0.9 leaves room for screen frames that come a little early, so a 60 Hz screen does not skip
  // every other drawing.
  if (realTime - lastLayerTime >= 0.9 / framesPerSecond) {
    const drawingStart = performance.now();
    drawFrame();
    // Each new drawing counts for a tenth of the average, so one slow drawing does not change much.
    averageDrawingMs = averageDrawingMs * 0.9 + (performance.now() - drawingStart) * 0.1;
    setFrameMs(averageDrawingMs);
  } else if (isCameraMoving()) {
    const now = getPageTime();
    const time = getWorldSeconds();
    putWorldOnScreen(now, time, realTime, getSkyState(now, time));
  }
}

askForRealLocation();
startWeather();
requestAnimationFrame(onScreenFrame);
