// The dark foreground frame: near-black plants in the corners of the screen, close to the camera, in
// front of the scene and the weather (see docs/frame-study.md). Each kind of scene has its own plants
// (see foreground-plants.js). The frame is fixed to the screen: each corner is drawn once in its day
// colors in the drawing cache (getCachedCanvas in canvas.js), and the tint goes over the copy.
// ?frame=off leaves it out.

import { getTestValue } from "../../core/test-values.js";
import {
  HEIGHT,
  PIXELS_PER_STEP,
  WIDTH,
  ctx,
  getCachedCanvas,
  getCoverScale,
  toFinePixel,
} from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { easeInOut } from "../drawing/math.js";
import { getSunHeight, isSunUp } from "../sky/sun.js";
import { getSceneAt } from "../world/camera.js";
import { JOIN_WIDTH, WORLD_SPACING } from "../world/layout.js";
import { SCENES } from "../world/scenes.js";
import { tintForSky } from "../world/world-view.js";
import { FRAME_KINDS } from "./foreground-plants.js";

// The kind of frame of each scene (see FRAME_KINDS): plants in the forests and the parks, grass at
// the beach, only a weed on the paved quay, dry grass, an agave and a rock in the desert, and dry
// grass and a thistle in the dry summer hills.
const FRAME_KIND_OF_SCENE = {
  spring: "meadow",
  summer: "beach",
  summerLake: "lake",
  bay: "lawn",
  harbour: "paved",
  rainforest: "jungle",
  autumn: "autumnHills",
  winter: "snowyForest",
  mildWinter: "winterPark",
  desert: "desert",
  desertSpring: "desert",
  desertAutumn: "desert",
  desertWinter: "desert",
  dryHills: "dryHills",
};

export function getFrameKindName(sceneName) {
  return FRAME_KIND_OF_SCENE[sceneName];
}

// The 4 corners, with the area of the screen each one fills when the whole scene shows. Not the same
// size on both sides: a frame looks best when one side is heavier. The top corners stay out of the
// middle third of the screen width, where the clock and the place name are.
const CORNERS = [
  { name: "topLeft", isLeft: true, isTop: true, area: { x: 0, y: 0, width: 104, height: 72 } },
  {
    name: "topRight",
    isLeft: false,
    isTop: true,
    area: { x: WIDTH - 64, y: 0, width: 64, height: 34 },
  },
  {
    name: "bottomLeft",
    isLeft: true,
    isTop: false,
    area: { x: 0, y: HEIGHT - 28, width: 68, height: 28 },
  },
  {
    name: "bottomRight",
    isLeft: false,
    isTop: false,
    area: { x: WIDTH - 52, y: HEIGHT - 28, width: 52, height: 28 },
  },
];

// In a join, the middle is where the scene under a screen edge changes (see world-view.js).
const JOIN_MIDDLE_X = WIDTH + JOIN_WIDTH / 2;
// From this many steps before the middle of a join, the corner at that screen edge sinks out of the
// screen, and after the middle the corner of the new scene comes back in.
const SINK_RANGE = 48;

// The scene under a screen x for the camera position (see camera.js), and how far the corner at that
// edge sinks out of the screen: 0 for not at all, 1 for all the way, at the middle of a join. Next to
// a join between two scenes with the same kind of frame, nothing sinks.
export function getSceneAtScreenX(cameraPosition, screenX) {
  const worldX = toFinePixel(cameraPosition * WORLD_SPACING) + screenX;
  const joinIndex = Math.round((worldX - JOIN_MIDDLE_X) / WORLD_SPACING);
  const joinMiddleX = joinIndex * WORLD_SPACING + JOIN_MIDDLE_X;
  const leftSceneName = getSceneAt(joinIndex);
  const rightSceneName = getSceneAt(joinIndex + 1);
  let sceneName = rightSceneName;
  if (worldX < joinMiddleX) {
    sceneName = leftSceneName;
  }
  if (getFrameKindName(leftSceneName) === getFrameKindName(rightSceneName)) {
    return { sceneName, sink: 0 };
  }
  const sink = Math.max(0, 1 - Math.abs(worldX - joinMiddleX) / SINK_RANGE);
  return { sceneName, sink };
}

// The part of the canvas that shows on the screen, in steps. The canvas covers the window
// (getCoverScale), so an upright phone shows only the middle of it. The canvas sits in the middle, so
// as much is cut off at the bottom as at the top. The cut is rounded down to whole fine pixels, so the
// area is never smaller than what shows, and the corners reach the screen edges: an area rounded in
// left a line of the scene under the bottom corners on a screen that is not 16:9.
export function getShownArea() {
  const stepsPerScreenPixel = 1 / (getCoverScale() * PIXELS_PER_STEP);
  const width = Math.min(WIDTH, window.innerWidth * stepsPerScreenPixel);
  const height = Math.min(HEIGHT, window.innerHeight * stepsPerScreenPixel);
  const cutX = toFinePixel((WIDTH - width) / 2);
  const cutY = toFinePixel((HEIGHT - height) / 2);
  return { left: cutX, top: cutY, width: WIDTH - 2 * cutX, height: HEIGHT - 2 * cutY };
}

// Where a corner goes on the canvas: at the corner of the shown area. On a narrow screen it keeps its
// share of the width: it moves out past the edge, so only its inner tips show. A sinking corner moves
// out over the top or the bottom edge. The bottom corners stand on the ground, so they move down with
// the world when the camera tilts up to the sky (tiltY).
function getCornerPlace(corner, shown, sink, tiltY) {
  const area = corner.area;
  const shownWidth = Math.min(area.width, toFinePixel((shown.width * area.width) / WIDTH));
  let x = shown.left + shown.width - shownWidth;
  if (corner.isLeft) {
    x = shown.left - (area.width - shownWidth);
  }
  const sinkSteps = toFinePixel(easeInOut(sink) * area.height);
  if (corner.isTop) {
    return { x, y: shown.top - sinkSteps };
  }
  return { x, y: shown.top + shown.height - area.height + sinkSteps + tiltY };
}

// Draws the frame over the scene. cameraPosition is from updateCamera (see camera.js), sky is the sky
// state of main.js, and tiltY the steps the world moves down on the way to the globe.
export function drawForegroundFrame(cameraPosition, sky, tiltY) {
  if (getTestValue("frame") === "off") {
    return;
  }
  const shown = getShownArea();
  const rimStrength = getRimLightStrength(sky);
  const frameSky = getFrameSky(sky.skyColors);
  for (const corner of CORNERS) {
    let edgeX = shown.left + shown.width;
    if (corner.isLeft) {
      edgeX = shown.left;
    }
    const edge = getSceneAtScreenX(cameraPosition, edgeX);
    const kindName = getFrameKindName(edge.sceneName);
    const kind = FRAME_KINDS[kindName];
    const drawPlants = kind[corner.name];
    if (drawPlants === null || edge.sink >= 1) {
      continue;
    }
    const colors = tintForSky(kind.makeColors(SCENES[edge.sceneName].colors), frameSky);
    const name = "frame " + kindName + " " + corner.name;
    const picture = getCachedCanvas(name, colors, drawPlants, corner.area);
    const place = getCornerPlace(corner, shown, edge.sink, tiltY);
    ctx.drawImage(picture, place.x, place.y, corner.area.width, corner.area.height);
    if (colors.nightShare > 0) {
      darkenForNight(name, picture, place, corner.area, colors.nightShare);
    }
    if (corner.isTop && rimStrength > 0) {
      drawRimLight(name, picture, place, corner.area, sky, rimStrength);
    }
  }
}

// The frame is in the shade close to the camera, so it gets a darker tint than the scene: the light
// pink of dawn would make it light. At night it also gets this much black over its tint, so it stays
// a dark shape against the dark sky: the night tint alone makes it about as bright as the top of the
// night sky.
const FRAME_TINT_DARKENING = 0.7;
const NIGHT_DARKENING = 0.4;

function getFrameSky(skyColors) {
  return { ...skyColors, tint: mixColors(skyColors.tint, "#000000", FRAME_TINT_DARKENING) };
}

// The rim light shows while the sun is less than this many degrees over the horizon. Its color is the
// warm light of a low sun, one color for all scenes: a rim colored again each frame to follow the
// sky made the slowest frame of a fast dusk about 3 ms slower.
const RIM_SUN_DEGREES = 10;
const RIM_MAX_STRENGTH = 0.6;
const RIM_COLOR = [255, 168, 96, 255];

// How strong the warm rim light on the branches is: only when the sun is low, and less behind clouds.
function getRimLightStrength(sky) {
  const skyColors = sky.skyColors;
  if (skyColors.isLightHidden === true || !isSunUp(sky.hour, sky.sunTimes)) {
    return 0;
  }
  const lowSunShare = 1 - getSunHeight(sky.hour, sky.sunTimes) / RIM_SUN_DEGREES;
  const strength = Math.min(1, Math.max(0, lowSunShare)) * skyColors.lightVisibility;
  return strength * RIM_MAX_STRENGTH;
}

// The masks of a corner picture, made once from it, by name: "shape" is the whole shape in black, for
// the night. "rim left" and "rim right" are, in the rim color, the pixels whose neighbor toward the
// sun is empty, with the sun on that side. A pixel with no plant behind it is left out, so a twig one
// fine pixel wide does not light up all over.
const masks = new Map();

function getMask(cornerName, picture, maskName) {
  const key = cornerName + " " + maskName;
  if (masks.has(key)) {
    return masks.get(key);
  }
  const width = picture.width;
  const height = picture.height;
  const pixels = picture.getContext("2d").getImageData(0, 0, width, height).data;
  // Outside the picture counts as plant, so the cut edges of the picture get no rim.
  const isPlant = (x, y) => {
    if (x < 0 || x >= width) {
      return true;
    }
    return pixels[(y * width + x) * 4 + 3] > 0;
  };
  let towardSun = 1;
  if (maskName === "rim left") {
    towardSun = -1;
  }
  let maskColor = RIM_COLOR;
  if (maskName === "shape") {
    maskColor = [0, 0, 0, 255];
  }
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const maskCtx = mask.getContext("2d");
  const maskImage = maskCtx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isPlant(x, y)) {
        continue;
      }
      const isRim = !isPlant(x + towardSun, y) && isPlant(x - towardSun, y);
      if (maskName === "shape" || isRim) {
        maskImage.data.set(maskColor, (y * width + x) * 4);
      }
    }
  }
  maskCtx.putImageData(maskImage, 0, 0);
  masks.set(key, mask);
  return mask;
}

// Darkens a corner at night: its black shape laid over it, as strong as the night.
function darkenForNight(cornerName, picture, place, area, nightShare) {
  const shape = getMask(cornerName, picture, "shape");
  ctx.globalAlpha = NIGHT_DARKENING * nightShare;
  ctx.drawImage(shape, place.x, place.y, area.width, area.height);
  ctx.globalAlpha = 1;
}

// Lays the rim light on a corner: 1 fine pixel on the edges that face the low sun.
function drawRimLight(cornerName, picture, place, area, sky, strength) {
  let maskName = "rim right";
  if (sky.lightPosition.x < WIDTH / 2) {
    maskName = "rim left";
  }
  const rim = getMask(cornerName, picture, maskName);
  ctx.globalAlpha = strength;
  ctx.drawImage(rim, place.x, place.y, area.width, area.height);
  ctx.globalAlpha = 1;
}
