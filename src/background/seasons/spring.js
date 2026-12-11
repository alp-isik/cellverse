// Spring: mountains behind a lake (or the sea, a river or fields, see water.js), a flower meadow,
// trees that fit the place and butterflies. The trees are fresh green, cream-white bird cherry in the
// Nordic countries, pink cherry in Japan, Korea and Washington D.C., apple blossom in Hardanger, or
// white plum blossom in China.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  PIXELS_PER_STEP,
  SHORE_Y,
  WIDTH,
  ctx,
  drawCached,
  toFinePixel,
} from "../drawing/canvas.js";
import { getPointsInStrip, makeRandomPoints } from "../drawing/math.js";
import { drawModels, drawModelsEachFrame, drawPickedModel, makeModel } from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  MOUNTAIN_HELPER_COLORS,
  NEAR_MOUNTAINS,
  drawMountains,
} from "../drawing/mountains.js";
import {
  drawShoreForest,
  drawShoreLine,
  makeShoreForestModels,
  makeStrokeTreeModel,
} from "../drawing/trees.js";
import { drawMeadowDetails, drawMeadowGround, makeGrassTuftModel } from "../drawing/grass.js";
import { drawFallingThings } from "../drawing/falling.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import {
  LATE_SPRING_FIREFLY_COUNT,
  drawButterflies,
  drawFireflies,
  isLateSpring,
} from "../life/insects.js";
import { drawJumpingFish } from "../life/water-animals.js";
import { drawSydneyFerry } from "../world/ferry.js";
import {
  BENCH_BOX,
  BENCH_COLORS,
  BENCH_GROUND_Y,
  drawBench,
  isBehindBench,
} from "../drawing/bench.js";
import { ROAD_COLORS } from "../drawing/far-fields.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawPlaceWater,
  drawSeaShore,
  drawWaterDownToBottom,
  getFarShoreColor,
  getFishTopY,
  getPlaceWaterColors,
  hasWaterInFront,
  hasWaterToTheHorizon,
} from "../drawing/water.js";
import { place } from "../../place/place.js";
import { pickPlaceStyle } from "../places/place-style.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { WINDOW_LIGHT_COLOR } from "./winter/cabin.js";
import { CAPE_PIER } from "../world/layout.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
const SPRING_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  farMountain: "#a3b8e0",
  mountain: "#7d9ad0",
  mountainSnow: "#f2f5fb",
  lake: ["#6aa8dc", "#5a98d0", "#4e8ac4"],
  lakeShine: "#a8d2f2",
  // By the sea (see water.js): a deeper, greener blue than the lake, and the rocky shore.
  sea: ["#5a9ac4", "#4a88b6", "#3e7aa8"],
  seaShine: "#a0cce6",
  ...SEA_SHORE_COLORS,
  // The fields of a place by a river or with no water near (see water.js), in May: ploughed
  // soil, grass, young crops and yellow rapeseed. The even ones have furrows in farFieldStripes.
  farFields: ["#9c7a56", "#64a846", "#86c256", "#e4d64e", "#a8d270", "#78b850"],
  farFieldStripes: ["#7c5e40", "#64a846", "#68a242", "#e4d64e", "#8cb858", "#78b850"],
  hedge: "#3c7632",
  hedgeLight: "#6aac48",
  farFieldHaze: "#a3b8e0",
  ...ROAD_COLORS,
  meadowLight: "#8fd65c",
  meadow: ["#62b44a", "#57a643", "#4c983c"],
  grass: "#4a8a3c",
  // The path where the people walk (see walk-path.js): its fill, its 2 edges and the small marks on it.
  walkPath: "#c4a676",
  walkPathEdge: "#9c8058",
  walkPathMark: "#e2d2b0",
  // Puddles on the path in the rain (see walk-path.js).
  puddle: "#7f8c98",
  // The low path lights (see walk-path.js).
  pathLightPost: "#3a3e44",
  puddleShine: "#c8d4e0",
  grassTuft: ["#3f7a33", "#5fae3a", "#a6d84a"],
  flowers: ["#ffffff", "#ffd84d", "#ff8fb8", "#b48cff"],
  farBush: ["#2f6e3e", "#4f9448", "#86c25e"],
  trunkLight: "#b08060",
  trunk: "#7a5238",
  trunkShade: "#4e3222",
  bark: "#3a2418",
  // The pier on the cape in the join between spring and summer (see drawSpringCoast).
  pier: "#8a6242",
  pierShade: "#5c3f2a",
  // The 2 cottages by the pier.
  houseWall: "#f2ebe0",
  houseRoof: "#b5523b",
  houseRoofOther: "#4f6a8a",
  houseDoor: "#6b4a32",
  houseWindow: "#3a4a5a",
  ...BENCH_COLORS,
  // The tulips next to the bench: red, pink and yellow, with green stems and leaves.
  tulips: ["#e0383e", "#ff8fb8", "#ffd84d"],
  tulipLeaf: "#3f8a34",
};

// The trees of spring by place: blossomTree is the big trees from dark to light, blossomBush one tree
// in four on the far shore, and petals the petals that fall. A green tree has no petals.
// fallenLeaves are the petals that lie on the bench.
const SPRING_TREE_LOOKS = {
  // Fresh green leafy trees, like the trees of the bay (Alp, 2026-11-25), but a lighter spring green,
  // so spring and summer still look different.
  green: {
    blossomTree: ["#2a6428", "#4a9636", "#7cc444", "#c2ea6e"],
    blossomBush: ["#4f9448", "#86c25e", "#b8e07a"],
    petals: [],
    // The bench calls them fallen leaves: here a few small flowers lie on it.
    fallenLeaves: ["#ffd84d", "#ff8fb8", "#ffffff"],
  },
  // Bird cherry: green leaves below, cream-white flowers on top.
  birdCherry: {
    blossomTree: ["#2f6b2a", "#5a9a3a", "#e6dcb8", "#fbf6e2"],
    blossomBush: ["#a89c74", "#d8ceaa", "#f6f0d8"],
    petals: ["#e6dcb8", "#fbf6e2"],
    fallenLeaves: ["#e6dcb8", "#fbf6e2", "#e6dcb8"],
  },
  // Cherry: green leaves below, pink blossoms on top.
  cherry: {
    blossomTree: ["#2f6b2a", "#5a9a3a", "#e27aa8", "#f8c6dc"],
    blossomBush: ["#b8628c", "#e08ab4", "#ffd0e4"],
    petals: ["#e27aa8", "#f8c6dc"],
    fallenLeaves: ["#e27aa8", "#f8c6dc", "#e27aa8"],
  },
  // Apple blossom: green leaves below, white flowers with a pink blush on top.
  apple: {
    blossomTree: ["#2f6b2a", "#5a9a3a", "#eebccb", "#fcf0f3"],
    blossomBush: ["#b8949f", "#e4c6d0", "#faecf0"],
    petals: ["#eebccb", "#fcf0f3"],
    fallenLeaves: ["#eebccb", "#fcf0f3", "#eebccb"],
  },
  // Plum blossom: it flowers before the leaves come, so a white crown with the soft grey-brown of the
  // branches in its shade.
  plum: {
    blossomTree: ["#8a7468", "#b8a89e", "#ebe6de", "#fefcf8"],
    blossomBush: ["#a8988e", "#dcd6cc", "#f8f6f0"],
    petals: ["#e6e2da", "#fefcf8"],
    fallenLeaves: ["#e6e2da", "#fefcf8", "#e6e2da"],
  },
};

// Which spring trees a place gets, by the same rule as its buildings (see place-style.js).
const SPRING_TREE_STYLES = {
  cities: {
    "US/Washington D.C.": "cherry",
    // The fruit villages of Hardanger, where the apple trees flower along the fjord in May, and their
    // municipalities, which the start place can give in place of the village.
    "NO/Ullensvang": "apple",
    "NO/Kvam": "apple",
    "NO/Ulvik": "apple",
    "NO/Lofthus": "apple",
    "NO/Utne": "apple",
    "NO/Kinsarvik": "apple",
    "NO/Odda": "apple",
    "NO/Jondal": "apple",
    "NO/Eidfjord": "apple",
    "NO/Norheimsund": "apple",
    "NO/Øystese": "apple",
  },
  countries: { JP: "cherry", KR: "cherry", CN: "plum" },
  regions: { nordic: "birdCherry" },
  general: "green",
};

// The last spring colors for each tree look, so the colors are not copied in every frame.
const springColorsByLook = {};

// The name of the spring trees of the shown place, a key of SPRING_TREE_LOOKS, like "birdCherry".
export function getSpringTreeLook() {
  return pickPlaceStyle(SPRING_TREE_STYLES, place.city);
}

// The spring colors for the shown place: SPRING_COLORS with the trees of the place.
export function getSpringColors() {
  const look = getSpringTreeLook();
  if (springColorsByLook[look] === undefined) {
    springColorsByLook[look] = { ...SPRING_COLORS, ...SPRING_TREE_LOOKS[look] };
  }
  return springColorsByLook[look];
}

// The parts of the spring scene, in the order they are drawn (see models.js).
// The tufts are out in the meadow, away from the trees. The small trees and the tufts stand behind
// the walk path (see walk-path.js), so they do not stand on it or cover the people.
export const SPRING_MODELS = [
  ...makeShoreForestModels(getSpringForestColors, 4),
  makeCherryTreeModel("cherry tree 1", 24, 172, 79),
  makeCherryTreeModel("cherry tree 2", 66, 166, 54),
  makeCherryTreeModel("cherry tree 3", 258, 168, 58),
  makeCherryTreeModel("cherry tree 4", 298, 172, 83),
  makeGrassTuftModel("tuft 1", 120, 152),
  // The bench stands where the autumn bench stands, facing the lake. Tuft 2 is left of it.
  makeModel("bench", { left: 146, top: 163, width: 23, height: 7 }, drawSpringBench),
  makeGrassTuftModel("tuft 2", 138, 170),
  makeGrassTuftModel("tuft 3", 196, 166),
  makeGrassTuftModel("tuft 4", 222, 152),
  makeCherryTreeModel("small cherry tree 1", 104, 172, 34),
  makeCherryTreeModel("small cherry tree 2", 238, 172, 32),
];

const springLakeShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 201);
const flowers = makeRandomPoints(70, SHORE_Y + 6, HEIGHT - 1, 202);
// The first butterflies of spring (see insects.js). They land only on flowers the bench does not hide.
const SPRING_BUTTERFLIES = ["brimstone", "smallWhite", "peacock"];
const butterflyFlowers = flowers.filter((flower) => !isBehindBench(flower));
const grassBlades = makeRandomPoints(375 * PIXELS_PER_STEP, SHORE_Y + 4, HEIGHT, 203);
const fallingPetals = makeRandomPoints(40, 0, HEIGHT, 204);

// The top edge of the meadow goes gently up and down.
export function getMeadowTopY(x) {
  return SHORE_Y + toFinePixel(Math.sin(x * 0.03 + 1) * 3);
}

// The colors of the forest on the far side of the lake. About one tree in four is in bloom, or a lighter
// green.
function getSpringForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.blossomBush];
}

// The far forest for a join. The scene itself draws it as models.
function drawSpringForest(colors, fromX, toX) {
  drawShoreForest(
    getSpringForestColors(colors),
    getFarShoreColor(colors, colors.farBush[0]),
    fromX,
    toX,
  );
}

// A tree in bloom, with a grass tuft at its foot. The models keep the name "cherry tree", so the saved
// edits of the edit mode still find them.
// Fallen petals lie under a tree in bloom. A green tree has no petals, so nothing lies under it.
function makeCherryTreeModel(name, x, baseY, height) {
  return makeStrokeTreeModel(
    name,
    x,
    baseY,
    height,
    (colors) => colors.blossomTree,
    (colors) => colors.petals,
  );
}

// The tulips by the bench: { dx, height, color } for each one, left of the left end of the bench. They
// stay clear of the path light at x 176 (see walk-path.js).
const BENCH_TULIPS = [
  { dx: 2, height: 3, color: 0 },
  { dx: 3.5, height: 4, color: 1 },
  { dx: 5, height: 3.5, color: 2 },
  { dx: 6.5, height: 4.5, color: 0 },
  { dx: 8, height: 3, color: 1 },
];

// The park bench, with a small group of tulips to its left. Each tulip is a stem with a leaf
// and a cup-shaped head: 3 fine pixels wide, with a notch in the middle of the top.
function drawSpringBench(colors) {
  drawBench(colors);
  BENCH_TULIPS.forEach((tulip) => {
    const x = BENCH_BOX.left - tulip.dx;
    const headY = BENCH_GROUND_Y - tulip.height;
    ctx.fillStyle = colors.tulipLeaf;
    ctx.fillRect(x, headY + 1, FINE_PIXEL, tulip.height - 1);
    ctx.fillRect(x - FINE_PIXEL, BENCH_GROUND_Y - 1.5, FINE_PIXEL, 1.5);
    ctx.fillStyle = colors.tulips[tulip.color];
    ctx.fillRect(x - FINE_PIXEL, headY + FINE_PIXEL, 3 * FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x - FINE_PIXEL, headY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x + FINE_PIXEL, headY, FINE_PIXEL, FINE_PIXEL);
  });
}

// The lake and the meadow, without the details, for the strip between two seasons (see joins.js).
// getGroundTopY gives the top edge of the meadow.
// getWaterTopY gives where the water starts, for the rocks of a sea shore.
export function drawSpringBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getPlaceWaterColors(colors), SHORE_Y + 6, fromX, toX);
  drawMeadowGround(colors, fromX, toX, getGroundTopY);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  // The grass and the flowers go on into the join, and fade out with this side of it.
  const stripBlades = getPointsInStrip(grassBlades, fromX, toX, getGroundTopY);
  const stripFlowers = getPointsInStrip(flowers, fromX, toX, getGroundTopY);
  drawMeadowDetails(colors, stripBlades, stripFlowers);
  drawWalkPath(colors, false, fromX, toX);
}

// The mountains and the far forest, for the strip between two seasons (see joins.js).
// getHeightShare makes the mountains sink into the sea, in the join next to summer.
export function drawSpringFarLand(colors, fromX, toX, getHeightShare) {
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
  drawSpringForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the spring scene that does not move.
function drawSpringLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, colors);
  drawFieldsOfPlace(colors, getMeadowTopY);
  drawModels(SPRING_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(getFarShoreColor(colors, colors.farBush[0]));
  drawMeadowGround(colors, 0, WIDTH, getMeadowTopY);
  drawSeaShore(colors, 0, WIDTH, getMeadowTopY);
  drawMeadowDetails(colors, grassBlades, flowers);
  drawWalkPath(colors, false);
}

export function drawSpring(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawPlaceWater(colors, springLakeShines, time, sky, SHORE_Y + 6);
  if (hasWaterInFront()) {
    drawJumpingFish(time, sky, colors.lakeShine, getFishTopY(), SHORE_Y - 4);
  }
  // The ferry of Sydney sails along the far shore, behind the land (see ferry.js). It needs open water
  // up to the far shore.
  if (hasWaterToTheHorizon()) {
    drawSydneyFerry(time, sky);
  }
  drawCached("spring", colors, (dayColors) => drawSpringLand(dayColors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("spring-trees", colors, (dayColors) => drawModels(SPRING_MODELS, dayColors, "front"));
  // In a strong wind, the leafy trees sway, so they are drawn in every frame (see trees.js).
  drawModelsEachFrame(SPRING_MODELS, colors, time, sky, "front");

  drawButterflies(SPRING_BUTTERFLIES, time, sky, butterflyFlowers);
  // A few fireflies on the nights at the end of spring.
  if (isLateSpring()) {
    drawFireflies(time, sky.colors.starBrightness, LATE_SPRING_FIREFLY_COUNT);
  }
  // Green trees have no petals.
  if (colors.petals.length > 0) {
    drawFallingThings(fallingPetals, time, {
      colors: colors.petals,
      size: FINE_PIXEL,
      fallSpeed: 7,
      windSpeed: 10,
      swayWidth: 3,
    });
  }
  drawPickedModel(SPRING_MODELS, colors, time, sky);
}

// 2 tiny cottages on the cape, by the pier, in front of the far forest. One character per fine pixel:
// r is the roof, w the wall, d the door and y a window. The windows light up at night.
const CAPE_COTTAGE = [
  "...rr...",
  "..rrrr..",
  ".rrrrrr.",
  "rrrrrrrr",
  ".wwwwww.",
  ".wydwyw.",
  ".wwdwww.",
];

// In join x: the left edge of each cottage, and its roof color in spring's colors.
const CAPE_COTTAGES = [
  { x: 68, roof: "houseRoof" },
  { x: 76, roof: "houseRoofOther" },
];

// The cottages stand on the far shore. sky gives the night: windows glow as it gets dark.
function drawCapeCottages(colors, sky) {
  const height = CAPE_COTTAGE.length * FINE_PIXEL;
  const topY = HORIZON_Y - 1.5 - height;
  CAPE_COTTAGES.forEach((cottage) => {
    const palette = {
      r: colors[cottage.roof],
      w: colors.houseWall,
      d: colors.houseDoor,
      y: colors.houseWindow,
    };
    drawColorPicture(CAPE_COTTAGE, palette, cottage.x, topY, FINE_PIXEL);
    // The window light glows, so it uses WINDOW_LIGHT_COLOR from cabin.js, not the tinted colors.
    const glow = sky.colors.starBrightness;
    if (glow > 0) {
      ctx.globalAlpha = glow;
      drawColorPicture(CAPE_COTTAGE, { y: WINDOW_LIGHT_COLOR }, cottage.x, topY, FINE_PIXEL);
      ctx.globalAlpha = 1;
    }
  });
}

// The pier on the cape, seen from the side: a plank deck with a dark edge under it,
// and a post every 3 steps down into the water. colors are spring's.
function drawCapePier(colors) {
  ctx.fillStyle = colors.pierShade;
  for (let x = CAPE_PIER.fromX + 2; x < CAPE_PIER.fromX + CAPE_PIER.length; x += 3) {
    ctx.fillRect(x, HORIZON_Y - 1, FINE_PIXEL, 1.5);
  }
  ctx.fillRect(CAPE_PIER.fromX, HORIZON_Y - 1.5, CAPE_PIER.length, FINE_PIXEL);
  ctx.fillStyle = colors.pier;
  ctx.fillRect(CAPE_PIER.fromX, HORIZON_Y - 2, CAPE_PIER.length, FINE_PIXEL);
}

// The cape in the join between spring and summer: the cottages and the pier on spring's far shore,
// in join x (see drawCoast in scenes.js).
export function drawSpringCoast(colors, sky) {
  drawCapeCottages(colors, sky);
  drawCapePier(colors);
}
