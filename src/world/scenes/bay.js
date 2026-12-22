// The bay: a second summer scene, for a place with summer all year, like Singapore (see getPlaceSceneRing
// in season.js). The beach has open sea, so it has no far shore for the skyline. The bay has one: green
// hills behind calm water, a dark green forest on the far shore with the skyline in front, a lawn with
// flower beds, leafy trees and a palm.

import { drawSkyline } from "../city/skyline.js";
import {
  HORIZON_Y,
  PIXELS_PER_STEP,
  SHORE_Y,
  WIDTH,
  WORLD_HEIGHT,
  toFinePixel,
} from "../drawing/canvas.js";
import { drawModels } from "../drawing/models.js";
import { makeRandomPoints } from "../drawing/points.js";
import { MOUNTAIN_HELPER_COLORS, drawMountainRows } from "../land/mountains.js";
import { drawWalkPath } from "../land/walk-path.js";
import { drawLake, drawWaterDownToBottom } from "../land/water.js";
import { SUMMER_FIREFLY_COUNT, drawButterflies, drawFireflies } from "../life/insects.js";
import { drawJumpingFish } from "../life/water-animals.js";
import { drawShoreForest, drawShoreLine, makeShoreForestModels } from "../plants/far-forest.js";
import {
  drawMeadowDetails,
  drawMeadowDetailsInStrip,
  drawMeadowGround,
  makeGrassTuftModel,
} from "../plants/grass.js";
import { makePalmModel } from "../plants/palms.js";
import { makeLeafyTreeModel } from "../plants/trees.js";
import { drawLandAndModels } from "./land-and-models.js";
import { SUMMER_FIELD_COLORS } from "./summer-lake.js";
import { SUMMER_COLORS } from "./summer/summer.js";

export const BAY_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // The fields for a join next to a scene with fields (see water.js).
  ...SUMMER_FIELD_COLORS,
  // Green hills, with no snow: a warm place. The far ones are paler and bluer.
  farMountain: "#8fb3a6",
  mountain: "#5a9270",
  // The bay is calm, in the blues of the summer sea.
  lake: [SUMMER_COLORS.sea[0], SUMMER_COLORS.sea[1], SUMMER_COLORS.sea[2]],
  lakeShine: "#a8d8f4",
  // A lawn, deeper green than the spring meadow.
  meadowLight: "#9ad85a",
  meadow: ["#4fa83e", "#46993a", "#3c8a34"],
  grass: "#3a7a30",
  walkPath: "#d2c2a4",
  walkPathEdge: "#a08e70",
  walkPathMark: "#ece2cc",
  puddle: "#7f8c98",
  puddleShine: "#c8d4e0",
  pathLightPost: "#3a3e44",
  grassTuft: ["#33702c", "#5fae3a", "#a6d84a"],
  // Flower beds: hibiscus red, yellow, white and pink.
  flowers: ["#e8423a", "#ffd84d", "#ffffff", "#ff8fb8"],
  // The forest on the far shore: dark, rich greens, some a bit yellow.
  farBush: ["#235a2e", "#3c8a3c", "#6cb04e"],
  farBushYellow: ["#2e652a", "#5a9a36", "#9cc84a"],
  trunkLight: "#a88466",
  trunk: "#76543c",
  trunkShade: "#4c3424",
  bark: "#3a2618",
  // Leafy summer trees, from dark to light.
  leafyTree: ["#1f5424", "#367e30", "#5fae3a", "#a6d84a"],
  palmTrunkLight: SUMMER_COLORS.palmTrunkLight,
  palmTrunk: SUMMER_COLORS.palmTrunk,
  palmRing: SUMMER_COLORS.palmRing,
  palmLeafHighlight: SUMMER_COLORS.palmLeafHighlight,
  palmLeafLight: SUMMER_COLORS.palmLeafLight,
  palmLeaf: SUMMER_COLORS.palmLeaf,
  palmLeafShade: SUMMER_COLORS.palmLeafShade,
  palmLeafBack: SUMMER_COLORS.palmLeafBack,
};

// The palm on the right, in front, where the spring scene has its big cherry tree. It leans to the
// right, away from the leafy tree next to it.
const BAY_PALM = { baseX: 298, baseY: 172, trunkHeight: 62, trunkBend: 10, size: 0.8 };

// The parts of the bay, in the order they are drawn (see models.js). They stand where the trees of
// the spring scene stand, so none stands on the walk path or covers the people.
export const BAY_MODELS = [
  ...makeShoreForestModels(getBayForestColors, 4),
  makeLeafyTreeModel("leafy tree 1", 24, 172, 76),
  makeLeafyTreeModel("leafy tree 2", 66, 166, 52),
  makeLeafyTreeModel("leafy tree 3", 258, 168, 56),
  makePalmModel("bay palm", BAY_PALM),
  makeGrassTuftModel("tuft 1", 120, 152),
  makeGrassTuftModel("tuft 2", 150, 170),
  makeGrassTuftModel("tuft 3", 196, 166),
  makeGrassTuftModel("tuft 4", 222, 152),
  makeLeafyTreeModel("small leafy tree 1", 104, 172, 32),
  makeLeafyTreeModel("small leafy tree 2", 238, 172, 30),
];

const bayShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 301);
const flowers = makeRandomPoints(56, SHORE_Y + 6, WORLD_HEIGHT - 1, 302);
// Butterflies of the flower beds (see insects.js).
const BAY_BUTTERFLIES = ["brimstone", "smallWhite", "smallTortoiseshell"];
const grassBlades = makeRandomPoints(460 * PIXELS_PER_STEP, SHORE_Y + 4, WORLD_HEIGHT, 303);

// The top edge of the lawn goes gently up and down, a bit other than the spring meadow.
export function getLawnTopY(x) {
  return SHORE_Y + toFinePixel(Math.sin(x * 0.025 + 2) * 3);
}

// The colors of the forest on the far shore. About one tree in four is a bit yellow.
function getBayForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.farBushYellow];
}

// The water and the lawn, without the details, for a join.
export function drawBayBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, SHORE_Y + 6, fromX, toX);
  drawMeadowGround(colors, fromX, toX, getGroundTopY);
  drawMeadowDetailsInStrip(colors, grassBlades, flowers, fromX, toX, getGroundTopY);
  drawWalkPath(colors, false, fromX, toX);
}

// The hills, the far forest and the skyline, for a join.
export function drawBayFarLand(colors, fromX, toX, getHeightShare) {
  drawMountainRows(colors, null, null, fromX, toX, getHeightShare);
  drawShoreForest(getBayForestColors(colors), colors.farBush[0], fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the bay that does not move.
function drawBayLand(colors) {
  drawMountainRows(colors, null, null);
  drawModels(BAY_MODELS, colors, "far");
  drawSkyline(colors);
  drawShoreLine(colors.farBush[0]);
  drawMeadowGround(colors, 0, WIDTH, getLawnTopY);
  drawMeadowDetails(colors, grassBlades, flowers);
  drawWalkPath(colors, false);
}

export function drawBay(colors, time, sky) {
  drawLake(colors.lake, colors.lakeShine, bayShines, time, sky, SHORE_Y + 6);
  drawJumpingFish(time, sky, colors.lakeShine, HORIZON_Y + 10, SHORE_Y - 4);
  drawLandAndModels("bay", colors, time, sky, drawBayLand, BAY_MODELS);

  drawButterflies(BAY_BUTTERFLIES, time, sky, flowers);
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
}
