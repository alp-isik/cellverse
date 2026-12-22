// Winter: snowy mountains behind a frozen lake (or the open sea, a frozen river or snowy fields, see
// water.js), a pine forest, a log cottage and a Christmas tree.

import { pseudoRandom } from "../../../core/math.js";
import { drawSkyline } from "../../city/skyline.js";
import {
  FINE_PIXEL,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  drawCached,
  toFinePixel,
} from "../../drawing/canvas.js";
import { drawModels, drawModelsEachFrame, makeModel } from "../../drawing/models.js";
import { makeRandomPoints } from "../../drawing/points.js";
import { drawBands } from "../../drawing/shapes.js";
import { ROAD_COLORS } from "../../land/far-fields.js";
import { MOUNTAIN_HELPER_COLORS, drawMountainRows } from "../../land/mountains.js";
import { drawWalkPath } from "../../land/walk-path.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawSea,
  drawSeaShore,
  drawWaterDownToBottom,
  getShownWaterKind,
  getWaterBandTopY,
} from "../../land/water.js";
import { drawSnowAnimal, makeDeerModel } from "../../life/land-animals.js";
import {
  PATH_LENGTH,
  PATH_START,
  drawStonePath,
  getPathHalfWidth,
  getPathMiddleX,
} from "./cabin-path.js";
import {
  CABIN,
  drawCabin,
  drawChimneySmoke,
  drawWindowLightOnSnow,
  getCabinRoofPeakY,
} from "./cabin.js";
import { makeChristmasTreeModel } from "./christmas-tree.js";
import { drawFarPineShore, drawFarPines, makeFarPineModels } from "./far-pine-forest.js";
import { makeBigPineModel } from "./snowy-pines.js";
import { drawCloudShadows } from "../../weather/cloud-shadows.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const WINTER_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  farMountain: "#a9bde0",
  mountain: "#7f98c6",
  mountainSnow: "#eef3fa",
  // The dark spruce forest on the white slopes under the tree line (see drawMountains).
  mountainForest: "#2b5352",
  // Ice on the lake, from far to near.
  ice: ["#cfe3f2", "#bfd8ee", "#afcde8"],
  iceShine: "#f2f8fd",
  iceCrack: "#8fb0cf",
  // By the sea the water stays open (see water.js): dark, cold blue, and snow on the rocks.
  sea: ["#4e6e8c", "#426280", "#385674"],
  seaShine: "#a8c0d8",
  ...SEA_SHORE_COLORS,
  seaRockSnow: "#f4f8fc",
  // The fields under snow, by a river or with no water near (see water.js). The even ones have
  // furrows in farFieldStripes, where the snow lies thin on the ridges.
  farFields: ["#eef4fa", "#e4edf7", "#f4f8fc", "#e8f0f8"],
  farFieldStripes: ["#d4e0ee", "#e4edf7", "#dce6f2", "#e8f0f8"],
  // The trees in the hedges are dark spruces.
  hedge: "#2a443c",
  hedgeLight: "#4e6e5e",
  farFieldHaze: "#a9bde0",
  // Snow on the farm roofs, and a ploughed road with packed grey snow.
  ...ROAD_COLORS,
  farmRoofSnow: "#f4f8fc",
  farRoad: "#c4ccd6",
  // Snow on the ground, from the lit top edge to the shade further down.
  snow: ["#f7f9fc", "#f1f5fa", "#e8eff7", "#dfe8f3"],
  snowShadow: "#c9d6e6",
  // The path where the people walk (see walk-path.js): its fill, its 2 edges and the small marks on it.
  walkPath: "#d3dce9",
  walkPathEdge: "#b1c0d4",
  walkPathMark: "#a3b5cc",
  // All pines come in 3 greens, like the 3 leaf colors of the autumn forest: the teal of the pine
  // in the picture, a green and a blue-green. Each pine picks one place in these lists: its
  // shadow, dark, middle and light shade.
  pineShadow: ["#1f3036", "#1c3226", "#1e2c34"],
  pineDark: ["#2b5352", "#295a3e", "#2e4a52"],
  pine: ["#2f6e62", "#3a7a50", "#3f6a6c"],
  pineLight: ["#3f9878", "#5ea56a", "#6a9a92"],
  pineSnow: "#f4f8fc",
  // Snow on the pines: white on the lit left side, light blue on the shaded right side,
  // and a blue shadow line under each lump, so it stands out from the snow on the ground.
  treeSnowLit: "#ffffff",
  treeSnowShaded: "#d3e0ef",
  treeSnowShadow: "#9fb6d0",
  // The trunk of the big pines: 3 browns near the cabin logs. The browns of the pine in the picture
  // (#683039, #8e4839, #3d2130) looked pink next to the green.
  trunk: "#5e3a28",
  trunkLight: "#84573a",
  trunkDark: "#3a241c",
  wreath: "#1f6b3a",
  cabinWall: "#7a4b32",
  cabinLog: "#5e3825",
  cabinLogLight: "#94603f",
  roof: "#4a2c22",
  door: "#3e2418",
  // The white trim around the door and the windows.
  trim: "#f2efe8",
  // Dark green shutters and red curtains on the windows.
  shutter: "#2e5a45",
  shutterLight: "#43795d",
  curtain: "#c8463c",
  // The flagstones of the path to the cabin: 4 warm stone tones, a lit top edge,
  // and the dark gaps between the stones.
  stone: ["#a39e98", "#b8b0a4", "#8f8c8a", "#c4bcae"],
  stoneLight: "#dcd6ca",
  stoneGap: "#6e6a68",
  // The red berries on the holly bushes and in the window boxes.
  berry: "#d6333a",
  smoke: "#c9ced8",
};

const WINTER_PINES = [
  { x: 14, baseY: 172, height: 81 },
  { x: 50, baseY: 170, height: 62 },
  { x: 272, baseY: 168, height: 58 },
  { x: 302, baseY: 172, height: 84 },
];

// The parts of the winter scene, in the order they are drawn (see models.js).
// Each big pine has its own green (0, 1 or 2), so pines next to each other look different.
export const WINTER_MODELS = [
  ...makeFarPineModels(),
  makeCabinModel(),
  makePathModel(),
  // Back to front, so a pine further back is drawn first.
  makeChristmasTreeModel(),
  // A deer grazes in the snow between the Christmas tree and the pines on the right.
  makeDeerModel("deer", 194, 160),
  makeBigPineModel("big pine 6", { x: 250, baseY: 164, height: 66 }, 1),
  makeBigPineModel("big pine 5", { x: 222, baseY: 168, height: 50 }, 2),
  makeBigPineModel("big pine 3", WINTER_PINES[2], 2),
  makeBigPineModel("big pine 2", WINTER_PINES[1], 1),
  makeBigPineModel("big pine 1", WINTER_PINES[0], 0),
  makeBigPineModel("big pine 4", WINTER_PINES[3], 0),
];

const iceShines = makeRandomPoints(16, HORIZON_Y + 6, SHORE_Y - 3, 401);
const seaShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 402);

// The frozen lake or river: pale blue ice with white shine lines and a few thin cracks. topY is where
// the water starts: the horizon, or the top of the river (see water.js). The fields cover the
// ice above the river's far bank. Ice does not move, so nothing here changes with time.
function drawFrozenLake(colors, topY) {
  drawBands(colors.ice, topY, SHORE_Y + 6);

  ctx.fillStyle = colors.iceShine;
  iceShines.forEach((shine) => {
    ctx.fillRect(shine.x, shine.y, shine.length * 2, FINE_PIXEL);
  });

  // Each crack zigzags to the right. pseudoRandom keeps its shape the same in every frame.
  // The cracks lie in the far part of the ice, or across the narrow river.
  ctx.fillStyle = colors.iceCrack;
  const crackStart = Math.min(8, toFinePixel((SHORE_Y - topY) / 3));
  const crackRange = Math.min(14, SHORE_Y - topY - 9);
  for (let crack = 0; crack < 6; crack++) {
    let x = Math.floor(pseudoRandom(crack, 1) * WIDTH);
    let y = topY + crackStart + Math.floor(pseudoRandom(crack, 2) * crackRange);
    for (let k = 0; k < 16; k++) {
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
      x += FINE_PIXEL;
      if (pseudoRandom(crack, k) > 0.6) {
        y += FINE_PIXEL;
      } else if (pseudoRandom(crack, k) < 0.25) {
        y -= FINE_PIXEL;
      }
    }
  }
}

// The snow field in front of the lake. Its top edge goes gently up and down and catches the light.
export function getSnowFieldTopY(x) {
  return SHORE_Y + toFinePixel(Math.sin(x * 0.03) * 3);
}

// getTopY gives the top edge at x. A join passes its own, so the edges of two seasons meet.
function drawSnowField(colors, fromX = 0, toX = WIDTH, getTopY = getSnowFieldTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
    ctx.fillStyle = colors.snow[0];
    ctx.fillRect(x, topY, FINE_PIXEL, WORLD_HEIGHT - topY);
    ctx.fillStyle = colors.snow[1];
    ctx.fillRect(x, topY + 2, FINE_PIXEL, WORLD_HEIGHT);
    ctx.fillStyle = colors.snow[2];
    ctx.fillRect(x, topY + 14, FINE_PIXEL, WORLD_HEIGHT);
    ctx.fillStyle = colors.snow[3];
    ctx.fillRect(x, topY + 34, FINE_PIXEL, WORLD_HEIGHT);
  }
}

// The cabin without its path. Its smoke and the window light on the snow move, so they are drawn
// in every frame. The box takes in the chimney smoke's start, the side wall and the snow along the walls.
function makeCabinModel() {
  const left = CABIN.centerX - CABIN.wallHalfWidth - 10;
  const top = getCabinRoofPeakY() - 8;
  const box = {
    left,
    top,
    width: CABIN.wallHalfWidth * 2 + CABIN.depth + 12,
    height: CABIN.baseY + 3 - top,
  };
  const drawMovingParts = (colors, time, sky) => {
    drawChimneySmoke(colors, time);
    drawWindowLightOnSnow(sky.colors.starBrightness);
  };
  return makeModel("cabin", box, drawCabin, "front", drawMovingParts);
}

// The flagstone path from the door, with its kerbs and lanterns. The lanterns stand up to 4 steps
// right of the path.
function makePathModel() {
  let left = WIDTH;
  let right = 0;
  for (let distance = PATH_START; distance < PATH_LENGTH; distance += 1) {
    left = Math.min(left, getPathMiddleX(distance) - getPathHalfWidth(distance));
    right = Math.max(right, getPathMiddleX(distance) + getPathHalfWidth(distance) + 4);
  }
  const top = CABIN.baseY + PATH_START - 4;
  const box = {
    left: Math.floor(left),
    top,
    width: Math.ceil(right - left),
    height: CABIN.baseY + PATH_LENGTH - top,
  };
  const model = makeModel("path", box, drawStonePath);
  model.isFlat = true;
  return model;
}

// Soft blue lines in the snow show where it is deeper.
function drawSnowDrifts(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = colors.snowShadow;
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    ctx.fillRect(x, SHORE_Y + 14 + toFinePixel(Math.sin(x * 0.04) * 3), FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, SHORE_Y + 36 + toFinePixel(Math.sin(x * 0.03 + 2) * 4), FINE_PIXEL, FINE_PIXEL);
  }
}

// The frozen lake and the snow field, without the details, for the strip between two seasons
// (see joins.js). getGroundTopY gives the top edge of the snow field.
// getWaterTopY gives where the water starts, for the rocks of a sea shore.
export function drawWinterBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getWinterWaterColors(colors), SHORE_Y + 6, fromX, toX);
  drawSnowField(colors, fromX, toX, getGroundTopY);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  drawSnowDrifts(colors, fromX, toX);
  drawWalkPath(colors, false, fromX, toX);
}

// The mountains and the far pines, for the strip between two seasons (see joins.js).
// Winter is never next to summer, but getHeightShare works here as in the other seasons.
export function drawWinterFarLand(colors, fromX, toX, getHeightShare) {
  drawMountainRows(colors, colors.mountainSnow, colors.mountainSnow, fromX, toX, getHeightShare);
  drawFarPines(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// The sea stays open in a snowy winter. A lake or a river freezes.
function getWinterWaterColors(colors) {
  if (getShownWaterKind() === "sea") {
    return colors.sea;
  }
  return colors.ice;
}

// Everything in the winter scene that does not move.
function drawWinterLand(colors) {
  drawMountainRows(colors, colors.mountainSnow, colors.mountainSnow);
  const kind = getShownWaterKind();
  if (kind === "lake" || kind === "river") {
    drawFrozenLake(colors, getWaterBandTopY());
  }
  drawFieldsOfPlace(colors, getSnowFieldTopY);
  drawModels(WINTER_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawFarPineShore(colors);
  drawSnowField(colors);
  drawSeaShore(colors, 0, WIDTH, getSnowFieldTopY);
  drawSnowDrifts(colors);
  drawWalkPath(colors, false);
}

export function drawWinter(colors, time, sky) {
  // By the sea the water is open, so it moves and is drawn in every frame. The land covers its edges.
  if (getShownWaterKind() === "sea") {
    drawSea(colors, seaShines, time, sky, SHORE_Y + 6);
  }
  drawCached("winter", colors, (dayColors) => drawWinterLand(dayColors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("winter-trees", colors, (dayColors) => drawModels(WINTER_MODELS, dayColors, "front"));
  // The hare or the fox runs in front of the cabin, behind the big pines (see land-animals.js).
  drawSnowAnimal(time, sky);
  // The smoke, the window light, the pines and the lights move, so they are drawn in every frame.
  drawModelsEachFrame(WINTER_MODELS, colors, time, sky, "front");
  // Falling snow is weather (see weather/snow.js), so a clear winter day has none.
}
