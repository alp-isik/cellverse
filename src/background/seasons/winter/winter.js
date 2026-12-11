// Winter: snowy mountains behind a frozen lake (or the open sea, a frozen river or snowy fields, see
// water.js), a pine forest, a log cottage and a Christmas tree.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  ctx,
  drawCached,
  toFinePixel,
} from "../../drawing/canvas.js";
import { deriveColors, mixColors, tintColors } from "../../drawing/colors.js";
import { makeRandomPoints, pseudoRandom } from "../../drawing/math.js";
import { drawBands, drawColorPicture } from "../../drawing/shapes.js";
import {
  drawModels,
  drawModelsEachFrame,
  drawNothing,
  drawPickedModel,
  makeModel,
} from "../../drawing/models.js";
import { drawCloudShadows } from "../../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  MOUNTAIN_HELPER_COLORS,
  NEAR_MOUNTAINS,
  drawMountains,
} from "../../drawing/mountains.js";
import {
  FAR_PINE_WIDEST,
  drawPineTree,
  drawSwayingPine,
  getBranchBendOffset,
  getPineMaxBranchLength,
  getPineTierBend,
  getPineTiers,
} from "../../drawing/pines.js";
import {
  CABIN,
  drawCabin,
  drawChimneySmoke,
  drawWindowLightOnSnow,
  getCabinRoofPeakY,
} from "./cabin.js";
import {
  PATH_LENGTH,
  PATH_START,
  drawStonePath,
  getPathHalfWidth,
  getPathMiddleX,
} from "./cabin-path.js";
import { drawSnowAnimal, makeDeerModel } from "../../life/land-animals.js";
import { drawSkyline } from "../../places/skyline.js";
import { drawWalkPath } from "../../drawing/walk-path.js";
import { ROAD_COLORS } from "../../drawing/far-fields.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawSea,
  drawSeaShore,
  drawWaterDownToBottom,
  getShownWaterKind,
  getWaterBandTopY,
} from "../../drawing/water.js";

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
  // in Alp's picture, a green and a blue-green. Each pine picks one place in these lists: its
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
  // The trunk of the big pines: 3 browns near the cabin logs. The browns of the pine in Alp's picture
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
  chimney: "#6b6b75",
  smoke: "#c9ced8",
};

// Lights glow, so the night does not make them darker. That is why they are not in WINTER_COLORS.
const CHRISTMAS_LIGHT_COLORS = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6a", "#ff7dd8"];
// The star on top of the Christmas tree, one fine pixel for each letter: l is the light side,
// y the yellow, and d the side in shade. The points are 1 fine pixel wide, so they look sharp.
const CHRISTMAS_STAR_COLORS = { l: "#fff6b8", y: "#ffd84a", d: "#e6a91f" };
const CHRISTMAS_STAR = [
  ".....l.....",
  ".....l.....",
  "....yld....",
  "....yld....",
  "yyylllyyydd",
  ".yyyllyyyd.",
  "..yyyyyyd..",
  "...yyydd...",
  "..yyy.ydd..",
  ".yy.....dd.",
];

const WINTER_PINES = [
  { x: 14, baseY: 172, height: 81 },
  { x: 50, baseY: 170, height: 62 },
  { x: 272, baseY: 168, height: 58 },
  { x: 302, baseY: 172, height: 84 },
];

// Each far pine has a place FAR_PINE_SPACING wide in its row, and stands at a random x in it.
// The front row's places sit halfway between the back row's places.
// They are here, above the models list, because the far pine models are made while this file loads.
const FAR_PINE_SPACING = 6;
// The lowest far pine and how much taller one can be, in grid steps, for each row. They are not
// much taller than the far trees of autumn, so the forest does not jump in height at a join.
const FAR_PINE_HEIGHTS = { back: { lowest: 9, extra: 7 }, front: { lowest: 7, extra: 7 } };

// The Christmas tree is the small pine by the cabin, where Alp moved it in the edit mode.
const CHRISTMAS_TREE = { x: 155, baseY: 155, height: 32 };

// Where the lights hang, counted from the top of the Christmas tree, for a tree LIGHTS_TREE_HEIGHT tall.
// drawChristmasLights scales them to the real tree.
const LIGHTS_TREE_HEIGHT = 56;
const CHRISTMAS_LIGHTS = [
  { dx: -1, dy: 6 },
  { dx: 2, dy: 10 },
  { dx: -3, dy: 13 },
  { dx: 3, dy: 18 },
  { dx: -5, dy: 21 },
  { dx: 6, dy: 25 },
  { dx: 2, dy: 27 },
  { dx: -8, dy: 28 },
  { dx: -4, dy: 34 },
  { dx: 7, dy: 36 },
  { dx: -10, dy: 40 },
  { dx: 1, dy: 42 },
  { dx: 11, dy: 43 },
  { dx: -14, dy: 45 },
  { dx: -6, dy: 46 },
  { dx: 13, dy: 46 },
];

// The parts of the winter scene, in the order they are drawn (see models.js).
// Each big pine has its own green (0, 1 or 2), so pines next to each other look different.
export const WINTER_MODELS = [
  ...makeFarPineModels(),
  makeCabinModel(),
  makePathModel(),
  // Back to front, so a pine further back is drawn first. The layout follows Alp's edits in the edit mode.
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
    ctx.fillRect(x, topY, FINE_PIXEL, HEIGHT - topY);
    ctx.fillStyle = colors.snow[1];
    ctx.fillRect(x, topY + 2, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.snow[2];
    ctx.fillRect(x, topY + 14, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.snow[3];
    ctx.fillRect(x, topY + 34, FINE_PIXEL, HEIGHT);
  }
}

// A dense pine forest along the horizon, in two rows. The back row is paler, because it is further
// away. The front row has needle strokes and snow. Under the pines, a dark row fills the gaps
// between them, and a slim line of snow runs along the ice, like the beach of the island in summer.
// fromX and toX limit the forest to a part of the width. The pines stand on the same places in every
// part of the world, so the forest goes on without a break. pseudoRandom picks each pine's green
// and height, the same in every frame.
function drawFarPines(colors, fromX = 0, toX = WIDTH) {
  getFarPineSpots(fromX, toX).forEach((spot) => drawFarPine(colors, spot));
  drawFarPineShore(colors, fromX, toX);
}

// Where the far pines stand: { isBack, x, baseY, height, seed } for each pine, the back row first.
// seed picks the pine's green. The rows reach a pine past fromX and toX, so no gap shows at the ends.
function getFarPineSpots(fromX, toX) {
  const spots = [];
  const firstPlace = Math.floor(fromX / FAR_PINE_SPACING) - 1;
  const lastPlace = Math.ceil(toX / FAR_PINE_SPACING) + 1;
  for (let place = firstPlace; place <= lastPlace; place++) {
    const x = place * FAR_PINE_SPACING + Math.round(pseudoRandom(place, 9) * 2);
    const height =
      FAR_PINE_HEIGHTS.back.lowest + Math.round(pseudoRandom(x, 9) * FAR_PINE_HEIGHTS.back.extra);
    spots.push({ isBack: true, x, baseY: HORIZON_Y - 2, height, seed: 8 });
  }
  for (let place = firstPlace; place <= lastPlace; place++) {
    const x =
      place * FAR_PINE_SPACING + FAR_PINE_SPACING / 2 + Math.round(pseudoRandom(place, 5) * 2) - 1;
    const height =
      FAR_PINE_HEIGHTS.front.lowest + Math.round(pseudoRandom(x, 5) * FAR_PINE_HEIGHTS.front.extra);
    spots.push({ isBack: false, x, baseY: HORIZON_Y - 1, height, seed: 6 });
  }
  return spots;
}

// One far pine. The back row is mixed toward the color of the far mountains, so it looks further away.
// Its snow is mixed less, so it still shows on every tree.
function drawFarPine(colors, spot) {
  const green = Math.floor(pseudoRandom(spot.x, spot.seed) * colors.pine.length);
  const pineColors = getWinterPineColors(colors, green);
  if (spot.isBack) {
    const paleColors = tintColors(pineColors, colors.farMountain, 0.6);
    paleColors.snowLit = mixColors(pineColors.snowLit, colors.farMountain, 0.15);
    paleColors.snowShaded = mixColors(pineColors.snowShaded, colors.farMountain, 0.15);
    drawPineTree(spot.x, spot.baseY, spot.height, paleColors);
  } else {
    drawPineTree(spot.x, spot.baseY, spot.height, pineColors);
  }
}

// Under the far pines: a dark row covers the foot of the pines and the gaps between them. It is
// 1.5 steps tall, with a ragged top, and mixed toward the far mountains, so it does not look like
// a hard bar. Under it, a slim line of snow.
function drawFarPineShore(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = mixColors(getWinterPineColors(colors, 0).leavesDark, colors.farMountain, 0.3);
  ctx.fillRect(fromX, HORIZON_Y - 2.5, toX - fromX, 1.5);
  // pseudoRandom picks the columns that reach a fine pixel higher, the same in every frame.
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    if (pseudoRandom(x, 17) < 0.5) {
      ctx.fillRect(x, HORIZON_Y - 3, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(fromX, HORIZON_Y - 1, toX - fromX, 1);
}

// The far pines of the scene itself as models, on the far layer. A far pine is at most
// FAR_PINE_WIDEST of its height wide on each side (see drawPineTree).
function makeFarPineModels() {
  return getFarPineSpots(0, WIDTH).map((spot, i) => {
    const halfWidth = Math.ceil(spot.height * FAR_PINE_WIDEST);
    const box = {
      left: spot.x - halfWidth,
      top: spot.baseY - spot.height,
      width: 2 * halfWidth,
      height: spot.height,
    };
    const name = `far pine ${i + 1}`;
    return makeModel(name, box, (colors) => drawFarPine(colors, spot), "far");
  });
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

// A box around a swaying pine: its widest branches and its full height, with room for the sway.
function getSwayingPineBox(pine) {
  const branchLength = getPineMaxBranchLength(pine);
  return {
    left: Math.floor(pine.x - branchLength - 2),
    top: Math.floor(pine.baseY - pine.height - 2),
    width: Math.ceil(branchLength * 2 + 4),
    height: Math.ceil(pine.height + 2),
  };
}

// A big pine. It sways, so it is drawn in every frame. green picks one of the 3 greens.
function makeBigPineModel(name, pine, green) {
  const drawPine = (colors, time) =>
    drawSwayingPine(name, pine, getBigPineColors(colors, green, pine), time);
  const model = makeModel(name, getSwayingPineBox(pine), drawNothing, "front", drawPine);
  model.makeVariant = (variant) => makeBigPineVariant(name, pine, green, variant);
  return model;
}

// How far apart in x the plans of two pine variants are, in grid steps (see makeBigPineVariant).
const PINE_VARIANT_SPACING = 37;

// A copy of a big pine with its own look. A pine's look comes from pseudoRandom with its x,
// so the copy plans a pine at another x, and moves it back to the pine's place when it draws it.
function makeBigPineVariant(name, pine, green, variant) {
  const shiftX = variant * PINE_VARIANT_SPACING;
  const plannedPine = { x: pine.x + shiftX, baseY: pine.baseY, height: pine.height };
  // The swaying pine caches its parts by name, so each variant needs its own name.
  const cacheName = name + "-variant-" + variant;
  const drawPine = (colors, time) => {
    ctx.save();
    ctx.translate(-shiftX, 0);
    drawSwayingPine(cacheName, plannedPine, getBigPineColors(colors, green, pine), time);
    ctx.restore();
  };
  return { box: getSwayingPineBox(pine), draw: drawNothing, drawEachFrame: drawPine };
}

// The Christmas tree, with its lights and the star. It is a pine like the big ones, with the same
// colors and snow. It sways, so it is drawn in every frame.
// Its copies look the same, because the lights hang on the branches of this one pine.
function makeChristmasTreeModel() {
  const drawTree = (colors, time) => {
    drawSwayingPine(
      "christmas-tree",
      CHRISTMAS_TREE,
      getBigPineColors(colors, 2, CHRISTMAS_TREE),
      time,
    );
    drawChristmasLights(time);
  };
  return makeModel(
    "christmas tree",
    getSwayingPineBox(CHRISTMAS_TREE),
    drawNothing,
    "front",
    drawTree,
  );
}

// The colors for a pine with snow, in one of the 3 greens (green is 0, 1 or 2).
// All winter pines use it: the big ones, the ones in the joins and the far ones.
export function getWinterPineColors(colors, green) {
  const pineColors = {
    leavesShadow: colors.pineShadow[green],
    leavesDark: colors.pineDark[green],
    leaves: colors.pine[green],
    leavesLight: colors.pineLight[green],
    trunk: colors.trunk,
    trunkLight: colors.trunkLight,
    trunkDark: colors.trunkDark,
    snowLit: colors.treeSnowLit,
    snowShaded: colors.treeSnowShaded,
    snowShadow: colors.treeSnowShadow,
    // The blue shadow on the snow at the foot of a big pine (see drawSwayingPine).
    footShadow: colors.snowShadow,
  };
  return pineColors;
}

// The ground line of the nearest big pines, and how much the pine furthest back is mixed toward
// the ice. A pine further back is a little paler, so a group of pines does not merge into one.
const NEAREST_PINE_BASE_Y = 172;
const FURTHEST_PINE_BASE_Y = 155;
const FURTHEST_PINE_PALENESS = 0.15;

// The colors of a big pine in one of the 3 greens, paler the further back it stands.
// The pine caches its parts, so the colors keep the day colors (see deriveColors in colors.js).
function getBigPineColors(colors, green, pine) {
  const distance =
    (NEAREST_PINE_BASE_Y - pine.baseY) / (NEAREST_PINE_BASE_Y - FURTHEST_PINE_BASE_Y);
  const paleness = Math.min(1, Math.max(0, distance)) * FURTHEST_PINE_PALENESS;
  return deriveColors(colors, (setColors) =>
    tintColors(getWinterPineColors(setColors, green), setColors.ice[0], paleness),
  );
}

// Soft blue lines in the snow show where it is deeper.
function drawSnowDrifts(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = colors.snowShadow;
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    ctx.fillRect(x, SHORE_Y + 14 + toFinePixel(Math.sin(x * 0.04) * 3), FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, SHORE_Y + 36 + toFinePixel(Math.sin(x * 0.03 + 2) * 4), FINE_PIXEL, FINE_PIXEL);
  }
}

// Each light moves up and down with the branch it hangs on. The star sits on the trunk, so it stays still.
function drawChristmasLights(time) {
  const tree = CHRISTMAS_TREE;
  const topY = tree.baseY - tree.height;
  const tiers = getPineTiers(tree);
  const scale = tree.height / LIGHTS_TREE_HEIGHT;

  CHRISTMAS_LIGHTS.forEach((light, i) => {
    // Each light blinks at its own moment, and the colors move along the tree each second.
    if (Math.sin(time * 3 + i * 1.7) > -0.3) {
      const x = tree.x + toFinePixel(light.dx * scale);
      const y = topY + toFinePixel(light.dy * scale);
      // The tiers go from the lowest to the highest, so the first one at or above the light
      // is the one it hangs on. A light above all tiers hangs on the highest one.
      let tier = tiers.find((oneTier) => oneTier.y <= y);
      if (tier === undefined) {
        tier = tiers[tiers.length - 1];
      }
      const bend = getPineTierBend(tree, tier, time);
      ctx.fillStyle =
        CHRISTMAS_LIGHT_COLORS[(i + Math.floor(time)) % CHRISTMAS_LIGHT_COLORS.length];
      ctx.fillRect(x, y + getBranchBendOffset(tree, tier, bend, x), 1, 1);
    }
  });

  // A star on top. It is 11 fine pixels wide, so its middle column is on the spire at tree.x.
  // It sits low on the spire, so it touches the top branches.
  drawColorPicture(CHRISTMAS_STAR, CHRISTMAS_STAR_COLORS, tree.x - 2.5, topY - 2, FINE_PIXEL);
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
  drawMountains(
    FAR_MOUNTAINS,
    colors.farMountain,
    colors.mountainSnow,
    colors,
    fromX,
    toX,
    getHeightShare,
  );
  drawMountains(
    NEAR_MOUNTAINS,
    colors.mountain,
    colors.mountainSnow,
    colors,
    fromX,
    toX,
    getHeightShare,
  );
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
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, colors);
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
  drawPickedModel(WINTER_MODELS, colors, time, sky);
}
