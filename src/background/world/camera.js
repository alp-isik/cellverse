// The camera: the four seasons stand side by side in one world, with a join between each two of them
// (see joins.js). The camera shows one part of the world. When the season changes, it slides to the
// new season, the short way around. In tour mode it glides around on its own: ?tour=slow or
// ?tour=fast in the address (?tour alone is slow). ?tour=paused stops the tour where it is.
// A visitor who asked the system for less motion (prefers-reduced-motion) gets jumps, not slides: the
// camera jumps to a new season, and the tour jumps from scene to scene. A tour from the address then
// waits, paused, until the visitor starts it.
//
// The sky, each season and each join are drawn on their own hidden canvas (a layer), 30 or 60 times
// per second (see frame-rate.js). While the camera moves, the layers are put together
// at the screen's own frame rate, so the slide looks smooth.

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { prefersLessMotion } from "../../core/motion.js";
import {
  SCENE_MARGIN,
  WIDTH,
  drawLayerAt,
  drawOnLayer,
  makeLayer,
  setWorldOffsetX,
  toFinePixel,
} from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { easeInOut, wrap } from "../drawing/math.js";
import { getPlaceSceneRing, getSeason } from "./season.js";
import { SCENES } from "./scenes.js";
import { drawJoin } from "./joins.js";
import { JOIN_WIDTH, WORLD_SPACING, getSceneRing, setSceneRing } from "./layout.js";
import { isStrongWind } from "../weather/wind.js";
import { addSettledSnow } from "../weather/snow.js";
import { addFrost } from "../weather/frost.js";
import { getWeatherLook } from "../weather/weather.js";
import { drawPathLights, drawPuddleRings, drawPuddles } from "../drawing/walk-path.js";
import { drawPartsInFrontOfPeople, drawPeople } from "../life/people.js";

const SLIDE_SECONDS_PER_SEASON = 2.5;
// How long the tour takes from one season to the next, for each tour speed.
const TOUR_SECONDS_PER_SEASON = { slow: 20, fast: 5 };

// position counts seasons from the start of the season ring (see layout.js): with all 4 seasons, 0 shows
// summer, 1 shows autumn, and 0.5 is half way, in the join between them. During a slide it can go
// below 0 or past 3, because the world goes around: -1 and 3 both show spring.
export const camera = {
  position: null,
  targetIndex: 0,
  slideFrom: 0,
  slideTo: 0,
  slideStartTime: 0,
  slideSeconds: 0,
  isTouring: false,
  tourStartPosition: 0,
  tourStartTime: 0,
  tourSecondsPerSeason: 0,
  // False until the first frame has set the season ring.
  hasRing: false,
};

export const skyLayer = makeLayer();
// One layer for each season and each join. A layer is made the first time its piece shows.
const pieceLayers = {};

// Returns the tour speed from the address: "slow", "fast", "paused", or null when there is no tour.
export function getTourSpeed() {
  const tourValue = getTestValue("tour");
  if (tourValue === null) {
    return null;
  }
  if (tourValue === "fast" || tourValue === "paused") {
    return tourValue;
  }
  return "slow";
}

export function isTourMode() {
  if (getTourSpeed() !== null) {
    return true;
  }
  return false;
}

// Runs once when the page starts (see main.js).
export function pauseTourFromAddress() {
  if (prefersLessMotion() && isTourMode() && getTourSpeed() !== "paused") {
    setTestValue("tour", "paused");
  }
}

// A paused tour has no seconds per season, so the camera stands still.
export function isCameraMoving() {
  const isGliding = camera.isTouring && camera.tourSecondsPerSeason > 0;
  if (isGliding || camera.slideSeconds > 0) {
    return true;
  }
  return false;
}

// The place in the scene ring for any index. The world goes around, so with 4 seasons -1 and 3 are
// both spring (3).
function getRingIndex(index) {
  return wrap(index, getSceneRing().length);
}

// The name of the scene at any index, a key of SCENES (see season.js).
export function getSceneAt(index) {
  return getSceneRing()[getRingIndex(index)];
}

// The name of the scene the camera is closest to, or null before the first frame. During the tour it
// changes as the scenes pass (the dots of the panel follow it, see demo.js).
export function getSceneInView() {
  if (camera.position === null) {
    return null;
  }
  return getSceneAt(Math.round(camera.position));
}

// The season the camera shows: in a tour the season of the scene in view, else the season of the
// date, the one the camera rests on or slides to.
export function getSeasonInView(now) {
  const sceneInView = getSceneInView();
  if (isTourMode() && sceneInView !== null) {
    return SCENES[sceneInView].season;
  }
  return getSeason(now);
}

// Where the camera rests for the season: the scene from ?scene= (the panel's dots set it) when it is a
// scene of the season in the ring, or else the first scene of the season. Its other scenes show in the tour.
function getRestIndex(ring, season) {
  const pickedScene = getTestValue("scene");
  const pickedIndex = ring.indexOf(pickedScene);
  if (pickedIndex !== -1 && SCENES[pickedScene].season === season) {
    return pickedIndex;
  }
  return ring.findIndex((sceneName) => SCENES[sceneName].season === season);
}

// The position closest to fromPosition that shows the season, so the camera takes the short way.
// When both ways are as long, it goes right.
function getClosestPosition(fromPosition, seasonIndex) {
  const length = getSceneRing().length;
  let position = seasonIndex;
  while (position <= fromPosition - length / 2) {
    position += length;
  }
  while (position > fromPosition + length / 2) {
    position -= length;
  }
  return position;
}

function startSlide(seasonIndex, time) {
  camera.targetIndex = seasonIndex;
  if (prefersLessMotion()) {
    camera.position = seasonIndex;
    camera.slideSeconds = 0;
    return;
  }
  camera.slideFrom = camera.position;
  camera.slideTo = getClosestPosition(camera.position, seasonIndex);
  camera.slideStartTime = time;
  camera.slideSeconds = Math.abs(camera.slideTo - camera.slideFrom) * SLIDE_SECONDS_PER_SEASON;
}

// Moves the camera for this frame and returns its position. season is the season the clock shows.
export function updateCamera(season, time) {
  // A new place can have other seasons. Then a position means another season, so the camera starts
  // again on the shown season, and a tour starts again from there. On the first frame the camera has
  // not moved yet, so its position stays (the screenshot tool sets it before).
  const ring = getPlaceSceneRing(season);
  if (ring.join(" ") !== getSceneRing().join(" ")) {
    setSceneRing(ring);
    if (camera.hasRing) {
      camera.position = null;
      camera.isTouring = false;
      camera.slideSeconds = 0;
    }
  }
  camera.hasRing = true;
  // A world of one scene, like winter all year in inner Antarctica, has no join, so the camera stays on
  // it, also in a tour. A place with summer all year has more than one summer scene (see season.js).
  if (ring.length === 1) {
    camera.position = 0;
    camera.slideSeconds = 0;
    return camera.position;
  }
  const seasonIndex = getRestIndex(ring, season);
  if (camera.position === null) {
    camera.position = seasonIndex;
    camera.targetIndex = seasonIndex;
  }

  // A paused tour keeps the camera where it is. It still counts as a tour, so Off slides back.
  if (getTourSpeed() === "paused") {
    camera.isTouring = true;
    camera.tourSecondsPerSeason = 0;
    return camera.position;
  }
  if (isTourMode()) {
    const secondsPerSeason = TOUR_SECONDS_PER_SEASON[getTourSpeed()];
    // A new tour, or a new tour speed, glides on from where the camera is now, so it does not jump.
    if (!camera.isTouring || camera.tourSecondsPerSeason !== secondsPerSeason) {
      camera.isTouring = true;
      camera.tourStartPosition = camera.position;
      camera.tourStartTime = time;
      camera.tourSecondsPerSeason = secondsPerSeason;
    }
    const glide = (time - camera.tourStartTime) / secondsPerSeason;
    if (prefersLessMotion()) {
      camera.position = (Math.round(camera.tourStartPosition) + Math.floor(glide)) % ring.length;
    } else {
      camera.position = (camera.tourStartPosition + glide) % ring.length;
    }
    return camera.position;
  }

  // The season changed, or the tour just ended: slide to the season.
  if (camera.isTouring || seasonIndex !== camera.targetIndex) {
    camera.isTouring = false;
    startSlide(seasonIndex, time);
  }

  if (camera.slideSeconds > 0) {
    const progress = (time - camera.slideStartTime) / camera.slideSeconds;
    if (progress >= 1) {
      camera.position = getRingIndex(camera.slideTo);
      camera.slideSeconds = 0;
    } else {
      camera.position = camera.slideFrom + (camera.slideTo - camera.slideFrom) * easeInOut(progress);
    }
  }
  return camera.position;
}

// Where a season stands in the world, for its mountains. It is the same for a season every time
// around the world, so its cached land never has to change.
function getSeasonWorldX(index) {
  return getRingIndex(index) * WORLD_SPACING;
}

// How dark it is, from 0 (day) to 1 (night), for lights in the cached land, like the windows of the
// skyline (see skyline.js). It is rounded to tenths, so the cached land is not drawn again in every frame.
function getNightShare(skyColors) {
  return Math.round(skyColors.starBrightness * 10) / 10;
}

// The colors a scene is drawn in now: its own, with settled snow and frost, tinted for the time of
// day, and what its parts need to know: how dark it is, the wind, and the sky tint. A season and a
// join both use it, so a part looks the same in both.
function getShownColors(scene, skyColors) {
  // Settled snow and frost go on before the night tint, so the night darkens them too.
  const seasonColors = addFrost(addSettledSnow(scene.colors, scene.groundColorNames), scene.frostColorNames);
  const colors = tintColors(seasonColors, skyColors.tint, skyColors.tintAmount);
  colors.nightShare = getNightShare(skyColors);
  colors.isStrongWind = isStrongWind();
  // A part with its own colors, like a farm or a tree from another season, tints them with these (see
  // getSeasonColorsLike in scenes.js). The colors are the key of the cached land, so the amount is
  // rounded: a tiny change in it must not draw the land again in every frame.
  colors.skyTint = skyColors.tint;
  colors.skyTintAmount = Math.round(skyColors.tintAmount * 100) / 100;
  return colors;
}

// Draws a season's scene on its layer. offsetX is where the scene is on the screen right now.
// The sun and moon stay in the sky, so their reflection on the water moves with the scene.
function drawSeasonPiece(index, offsetX, view) {
  const sceneName = getSceneAt(index);
  const scene = SCENES[sceneName];
  const groundColors = getShownColors(scene, view.skyColors);
  const sceneLight = { x: view.lightPosition.x - offsetX, y: view.lightPosition.y };
  setWorldOffsetX(getSeasonWorldX(index));
  const sceneSky = { colors: view.skyColors, lightPosition: sceneLight, offsetX: offsetX };
  scene.draw(groundColors, view.time, sceneSky);
  drawPathLights(groundColors);
  if (getWeatherLook().rain > 0) {
    if (scene.hasPuddlesAlways !== true) {
      drawPuddles(groundColors);
    }
    drawPuddleRings(groundColors, view.time);
  }
  // The people walk at the front, behind only the parts that stand in front of their path (see people.js).
  drawPeople(scene.season, sceneName, view.time, sceneSky);
  drawPartsInFrontOfPeople(sceneName, scene.models, groundColors, view.time, sceneSky);
  setWorldOffsetX(0);
}

// Draws the join after the season at index on its layer. offsetX is where the join is on the screen
// right now, so its reflection stands under the sun or moon.
function drawJoinPiece(index, offsetX, view) {
  const leftSceneName = getSceneAt(index);
  const rightSceneName = getSceneAt(index + 1);
  const leftScene = SCENES[leftSceneName];
  const rightScene = SCENES[rightSceneName];
  const leftColors = getShownColors(leftScene, view.skyColors);
  const rightColors = getShownColors(rightScene, view.skyColors);
  // The right season's world x is one spacing after the left one's, also where the world goes around,
  // so the mountains of both sides line up.
  const leftWorldX = getSeasonWorldX(index);
  const joinLight = { x: view.lightPosition.x - offsetX, y: view.lightPosition.y };
  const sky = { colors: view.skyColors, lightPosition: joinLight, offsetX: offsetX };
  drawJoin(leftSceneName, rightSceneName, leftColors, rightColors, view.time, leftWorldX, leftWorldX + WORLD_SPACING, sky);
  // The people of both seasons walk on into the join, so they do not vanish at a season's edge.
  // The left season's x is WIDTH more than the join's x, and the right season's JOIN_WIDTH less.
  drawPeople(leftScene.season, leftSceneName, view.time, sky, -WIDTH);
  drawPeople(rightScene.season, rightSceneName, view.time, sky, JOIN_WIDTH);
}

// Returns the layer of a piece (a season or a join), drawn in this round.
// A piece that just came into view is drawn now.
function getPieceLayer(piece, offsetX, view) {
  if (pieceLayers[piece.name] === undefined) {
    pieceLayers[piece.name] = makeLayer();
  }
  const layer = pieceLayers[piece.name];
  if (layer.drawnInRound !== view.round) {
    drawOnLayer(layer, () => {
      if (piece.isJoin) {
        drawJoinPiece(piece.index, offsetX, view);
      } else {
        drawSeasonPiece(piece.index, offsetX, view);
      }
    });
    layer.drawnInRound = view.round;
  }
  return layer;
}

// The seasons and joins near the camera. The joins come first, so the trees at the edge of a season
// show over the join next to it.
function getPiecesNear(firstIndex) {
  const pieces = [];
  for (let index = firstIndex - 1; index <= firstIndex + 1; index++) {
    const name = getSceneAt(index) + "-" + getSceneAt(index + 1);
    pieces.push({ name: name, isJoin: true, index: index, worldX: index * WORLD_SPACING + WIDTH, width: JOIN_WIDTH });
  }
  for (let index = firstIndex - 1; index <= firstIndex + 1; index++) {
    pieces.push({ name: getSceneAt(index), isJoin: false, index: index, worldX: index * WORLD_SPACING, width: WIDTH });
  }
  return pieces;
}

// Puts the sky and the part of the world the camera shows on the screen. view holds skyColors, time,
// lightPosition and round, which counts how often the layers were drawn.
export function drawWorld(position, view) {
  // The camera's left edge in the world, rounded to whole fine pixels, so the pieces stay sharp.
  const cameraX = toFinePixel(position * WORLD_SPACING);
  drawLayerAt(skyLayer, 0);

  getPiecesNear(Math.floor(cameraX / WORLD_SPACING)).forEach((piece) => {
    const offsetX = piece.worldX - cameraX;
    // Skip a piece that is not on the screen. A season's layer has SCENE_MARGIN on both sides, where
    // the trees at its edges reach over the join next to it. So a season stays until its margins are
    // off the screen too, or its edge trees would vanish in view. A join's margin never shows,
    // because the seasons cover it, so a join goes as soon as its own strip is off the screen.
    // That saves about 7 ms per frame while the camera stands on a season.
    let margin = SCENE_MARGIN;
    if (piece.isJoin) {
      margin = 0;
    }
    if (offsetX - margin >= WIDTH || offsetX + piece.width + margin <= 0) {
      return;
    }
    drawLayerAt(getPieceLayer(piece, offsetX, view), offsetX);
  });
}
