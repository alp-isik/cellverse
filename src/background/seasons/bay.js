// The bay: a second summer scene, for a place with summer all year, like Singapore (see getPlaceSceneRing
// in season.js). The beach has open sea, so it has no far shore for the skyline. The bay has one: green
// hills behind calm water, a dark green forest on the far shore with the skyline in front, a lawn with
// flower beds, leafy trees and a palm.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  PIXELS_PER_STEP,
  WIDTH,
  ctx,
  drawCached,
  toFinePixel,
} from "../drawing/canvas.js";
import { makeRandomPoints, withSeededRandom } from "../drawing/math.js";
import { drawModels, drawModelsEachFrame, drawPickedModel, makeModel } from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  NEAR_MOUNTAINS,
  drawLake,
  drawMountains,
  drawWaterDownToBottom,
  MOUNTAIN_HELPER_COLORS,
  getPointsInStrip,
} from "../drawing/landscape.js";
import { drawShoreForest, drawShoreLine, makeShoreForestModels, makeStrokeTreeModel } from "../drawing/trees.js";
import { drawGrassBlades, drawGrassTuft } from "../drawing/grass.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { SUMMER_FIREFLY_COUNT, drawButterflies, drawFireflies, drawJumpingFish } from "../life/animals.js";
import { SUMMER_COLORS, makePalmModel } from "./summer.js";
import { SUMMER_FIELD_COLORS } from "./summer-lake.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const BAY_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // The fields for a join next to a scene with fields (see water-kinds.js).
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
  // The path where the people walk (see walk-path.js): its fill, its 2 edges and the small marks on it.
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

// All scenes have their shore at about y 140, so the shore stays level from scene to scene.
const LAWN_TOP_Y = 140;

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
  makeBayTuftModel("tuft 1", 120, 152),
  makeBayTuftModel("tuft 2", 150, 170),
  makeBayTuftModel("tuft 3", 196, 166),
  makeBayTuftModel("tuft 4", 222, 152),
  // A seeded random plans their leaves, so the other random parts of the scene stay the same.
  withSeededRandom(31, () => makeLeafyTreeModel("small leafy tree 1", 104, 172, 32)),
  withSeededRandom(32, () => makeLeafyTreeModel("small leafy tree 2", 238, 172, 30)),
];

const bayShines = makeRandomPoints(20, HORIZON_Y + 6, LAWN_TOP_Y - 4, 301);
const flowers = makeRandomPoints(45, LAWN_TOP_Y + 6, HEIGHT - 1, 302);
// Butterflies of the flower beds (see animals.js).
const BAY_BUTTERFLIES = ["brimstone", "smallWhite", "smallTortoiseshell"];
const grassBlades = makeRandomPoints(375 * PIXELS_PER_STEP, LAWN_TOP_Y + 4, HEIGHT, 303);

// The top edge of the lawn goes gently up and down, a bit other than the spring meadow.
export function getLawnTopY(x) {
  return LAWN_TOP_Y + toFinePixel(Math.sin(x * 0.025 + 2) * 3);
}

// The lawn in front of the bay. Its top edge catches the light.
// getTopY gives the top edge at x. A join passes its own, so the edges of two scenes meet.
function drawLawn(colors, fromX = 0, toX = WIDTH, getTopY = getLawnTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
    ctx.fillStyle = colors.meadowLight;
    ctx.fillRect(x, topY, FINE_PIXEL, 1);
    ctx.fillStyle = colors.meadow[0];
    ctx.fillRect(x, topY + 1, FINE_PIXEL, HEIGHT - topY);
    ctx.fillStyle = colors.meadow[1];
    ctx.fillRect(x, topY + 12, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.meadow[2];
    ctx.fillRect(x, topY + 30, FINE_PIXEL, HEIGHT);
  }
}

// The colors of the forest on the far shore. About one tree in four is a bit yellow.
function getBayForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.farBushYellow];
}

// The far forest for a join. The scene itself draws it as models.
function drawBayForest(colors, fromX, toX) {
  drawShoreForest(getBayForestColors(colors), colors.farBush[0], fromX, toX);
}

function makeLeafyTreeModel(name, x, baseY, height) {
  return makeStrokeTreeModel(name, x, baseY, height, (colors) => colors.leafyTree);
}

// A grass tuft 10 steps wide. Its box takes in the dark patch and the blades (see drawGrassTuft).
function makeBayTuftModel(name, x, y) {
  const box = { left: x - 8, top: y - 4, width: 16, height: 6 };
  return makeModel(name, box, (colors) => drawGrassTuft(x, y, 10, colors.grassTuft));
}

// The water and the lawn, without the details, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the lawn.
export function drawBayBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, LAWN_TOP_Y + 6, fromX, toX);
  drawLawn(colors, fromX, toX, getGroundTopY);
  // The grass and the flowers go on into the join, and fade out with this side of it.
  const stripBlades = getPointsInStrip(grassBlades, fromX, toX, getGroundTopY);
  const stripFlowers = getPointsInStrip(flowers, fromX, toX, getGroundTopY);
  drawLawnDetails(colors, stripBlades, stripFlowers);
  drawWalkPath(colors, false, fromX, toX);
}

// The hills, the far forest and the skyline, for the strip between two scenes (see joins.js).
// getHeightShare makes the hills sink into the sea, in the join next to the beach.
export function drawBayFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawBayForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// The grass blades and the flowers of the lawn. A join gives its own points (see drawBayBase).
function drawLawnDetails(colors, blades = grassBlades, flowerPoints = flowers) {
  drawGrassBlades(blades, colors.grassTuft);

  // Each flower is a colored dot on a green stem.
  flowerPoints.forEach((flower, i) => {
    ctx.fillStyle = colors.grass;
    ctx.fillRect(flower.x, flower.y + 1, 1, 1);
    ctx.fillStyle = colors.flowers[i % colors.flowers.length];
    ctx.fillRect(flower.x, flower.y, 1, 1);
  });
}

// Everything in the bay that does not move.
function drawBayLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawModels(BAY_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(colors.farBush[0]);
  drawLawn(colors);
  drawLawnDetails(colors);
  drawWalkPath(colors, false);
}

export function drawBay(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawLake(colors.lake, colors.lakeShine, bayShines, time, sky, LAWN_TOP_Y + 6);
  drawJumpingFish(time, sky, colors.lakeShine, HORIZON_Y + 10, LAWN_TOP_Y - 4);
  drawCached("bay", colors, () => drawBayLand(colors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("bay-trees", colors, () => drawModels(BAY_MODELS, colors, "front"));
  // The palm sways, and in a strong wind the leafy trees sway too, so they are drawn in every frame.
  drawModelsEachFrame(BAY_MODELS, colors, time, sky, "front");

  drawButterflies(BAY_BUTTERFLIES, time, sky, flowers);
  // Fireflies on warm nights, like on the beach.
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
  drawPickedModel(BAY_MODELS, colors, time, sky);
}
