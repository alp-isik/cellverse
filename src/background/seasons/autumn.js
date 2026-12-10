// Autumn: the view from a hill over a lake (or the sea, a river or fields, see water-kinds.js), with
// colorful trees and falling leaves.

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
  drawMountains,
  drawWaterDownToBottom,
  MOUNTAIN_HELPER_COLORS,
  getPointsInStrip,
} from "../drawing/landscape.js";
import { drawShoreForest, drawShoreLine, makeShoreForestModels, makeStrokeTreeModel } from "../drawing/trees.js";
import { drawGrassBlades, drawGrassTuft } from "../drawing/grass.js";
import { BENCH_BOX, BENCH_COLORS, drawBench } from "../drawing/bench.js";
import { drawFallingThings } from "../drawing/falling.js";
import { drawDucks, drawJumpingFish, drawSquirrel } from "../life/animals.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { drawSydneyFerry } from "../world/ferry.js";
import { ROAD_COLORS } from "../drawing/far-fields.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawPlaceWater,
  drawSeaShore,
  getFishTopY,
  getPlaceWaterColors,
  hasWaterInFront,
  hasWaterToTheHorizon,
  getFarShoreColor,
} from "../drawing/water-kinds.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const AUTUMN_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  farMountain: "#9fb0dc",
  farMountainSnow: "#e8ecf4",
  mountain: "#7189c8",
  lake: ["#5f8fc4", "#4f7fb6", "#4472a8"],
  lakeShine: "#8fb5dd",
  // By the sea (see water-kinds.js): a greyer blue than the lake, and the rocky shore.
  sea: ["#5888b0", "#4a78a2", "#3e6a94"],
  seaShine: "#88b0d4",
  ...SEA_SHORE_COLORS,
  // The fields of a place by a river or with no water near (see water-kinds.js), after the harvest:
  // ploughed soil, faded pasture, stubble, green winter wheat and yellowed grass. The even ones have
  // furrows in farFieldStripes.
  farFields: ["#8a6440", "#a2ac5a", "#dcb868", "#7c9a4a", "#74523a", "#c8b05a"],
  farFieldStripes: ["#6c4c30", "#a2ac5a", "#c09a4c", "#7c9a4a", "#5a3e2a", "#c8b05a"],
  hedge: "#8a4620",
  hedgeLight: "#d8822e",
  farFieldHaze: "#9fb0dc",
  ...ROAD_COLORS,
  // Round straw bales on the field after the harvest.
  strawBale: ["#9a7a36", "#d0aa52", "#eed48a"],
  hill: ["#ebb03e", "#dc962f", "#c87e28"],
  grassTuft: ["#9a5a1e", "#e3a536", "#f6d474"],
  fallenLeaves: ["#d9822b", "#c4422b", "#e8b33a"],
  // Birch trunks: white bark with a grey shade and black marks.
  trunkLight: "#ffffff",
  trunk: "#e8e4dc",
  trunkShade: "#9a948c",
  bark: "#2e2a28",
  // 4 shades for each leaf color, from dark to light.
  orangeLeaves: ["#7a3a12", "#c4581c", "#ec8a2e", "#f8c27a"],
  redLeaves: ["#5e1a14", "#9e2f22", "#cf4a2f", "#ee8a5e"],
  yellowLeaves: ["#6e5212", "#b88a1e", "#e3b83a", "#f6e08a"],
  ...BENCH_COLORS,
  // The path where the people walk (see walk-path.js): its fill, its 2 edges and the small marks on it.
  walkPath: "#9a7650",
  walkPathEdge: "#6e5236",
  walkPathMark: "#d8642a",
  // Puddles on the path in the rain (see walk-path.js).
  puddle: "#6f7a84",
  // The low path lights (see walk-path.js).
  pathLightPost: "#3a3632",
  puddleShine: "#b8c4d0",
};

// All seasons have their shore at about y 140, so the shore stays level from season to season.
const LAKE_BOTTOM_Y = 140;
// Where the ducks swim: the bottom of their bodies, in the near part of the lake. A duck is small, so
// further out it would be too small to see (see sizes.js).
const DUCK_WATER_Y = 133;

// The parts of the autumn scene, in the order they are drawn (see models.js).
export const AUTUMN_MODELS = [
  ...makeShoreForestModels(getAutumnForestColors, 3),
  makeModel("bench", BENCH_BOX, drawBench),
  makeAutumnTreeModel("orange tree 1", 20, 172, 81, "orangeLeaves"),
  makeAutumnTreeModel("yellow tree", 62, 168, 56, "yellowLeaves"),
  makeAutumnTreeModel("red tree", 262, 170, 60, "redLeaves"),
  makeAutumnTreeModel("orange tree 2", 300, 172, 84, "orangeLeaves"),
  // A seeded random plans their leaves, so the other random parts of the scene stay the same. They stand
  // behind the walk path (see walk-path.js), so they do not stand on it or cover the people.
  withSeededRandom(11, () => makeAutumnTreeModel("small yellow tree", 98, 172, 34, "yellowLeaves")),
  withSeededRandom(12, () => makeAutumnTreeModel("small red tree", 222, 172, 36, "redLeaves")),
];

const autumnLakeShines = makeRandomPoints(20, HORIZON_Y + 6, LAKE_BOTTOM_Y - 4, 101);
const fallenLeaves = makeRandomPoints(70, LAKE_BOTTOM_Y + 8, HEIGHT, 102);
const hillBlades = makeRandomPoints(325 * PIXELS_PER_STEP, LAKE_BOTTOM_Y + 6, HEIGHT, 103);
const fallingLeaves = makeRandomPoints(30, 0, HEIGHT, 104);

// The colors of the forest on the far side of the lake: round tree tops in orange, red and yellow.
// Far trees look paler, so they use the lighter 3 of the 4 leaf shades.
function getAutumnForestColors(colors) {
  return [colors.orangeLeaves, colors.redLeaves, colors.yellowLeaves].map((leaves) => leaves.slice(1));
}

// The far forest for a join. The scene itself draws it as models.
function drawAutumnForest(colors, fromX, toX) {
  drawShoreForest(getAutumnForestColors(colors), getFarShoreColor(colors, colors.redLeaves[1]), fromX, toX);
}

// The hill we look out from. Its top edge goes gently up and down.
export function getHillTopY(x) {
  return LAKE_BOTTOM_Y + toFinePixel(Math.sin(x * 0.02) * 5);
}

// The hill in bands, without the grass and leaves. fromX and toX limit it to a part of the width.
// getTopY gives the top edge at x. A join passes its own, so the edges of two seasons meet.
function drawAutumnHillGround(colors, fromX = 0, toX = WIDTH, getTopY = getHillTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
    ctx.fillStyle = colors.hill[0];
    ctx.fillRect(x, topY, FINE_PIXEL, HEIGHT - topY);
    ctx.fillStyle = colors.hill[1];
    ctx.fillRect(x, topY + 8, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.hill[2];
    ctx.fillRect(x, topY + 24, FINE_PIXEL, HEIGHT);
  }
}

function drawAutumnHill(colors) {
  drawAutumnHillGround(colors);
  drawSeaShore(colors, 0, WIDTH, getHillTopY);
  drawHillDetails(colors, hillBlades, fallenLeaves);
}

// The grass blades and the fallen leaves on the hill. A join gives its own points (see drawAutumnBase).
function drawHillDetails(colors, blades, leaves) {
  drawGrassBlades(blades, colors.grassTuft);
  leaves.forEach((leaf, i) => {
    ctx.fillStyle = colors.fallenLeaves[i % colors.fallenLeaves.length];
    ctx.fillRect(leaf.x, leaf.y, 2, 1);
  });
}

// A birch with a grass tuft at its foot. name must be different for each model in the season.
// leafColors names the leaf colors in AUTUMN_COLORS. Fallen leaves lie under it, in its 3 darker leaf
// shades, so they show on the yellow hill.
function makeAutumnTreeModel(name, x, baseY, height, leafColors) {
  const getFallenColors = (colors) => colors[leafColors].slice(0, 3);
  return makeStrokeTreeModel(name, x, baseY, height, (colors) => colors[leafColors], getFallenColors);
}

// The lake and the hill, without the details, for the strip between two seasons (see joins.js).
// getGroundTopY gives the top edge of the hill.
// getWaterTopY gives where the water starts, for the rocks of a sea shore.
export function drawAutumnBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getPlaceWaterColors(colors), LAKE_BOTTOM_Y + 6, fromX, toX);
  drawAutumnHillGround(colors, fromX, toX, getGroundTopY);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  // The grass and the fallen leaves go on into the join, and fade out with this side of it.
  const stripBlades = getPointsInStrip(hillBlades, fromX, toX, getGroundTopY);
  const stripLeaves = getPointsInStrip(fallenLeaves, fromX, toX, getGroundTopY);
  drawHillDetails(colors, stripBlades, stripLeaves);
  drawWalkPath(colors, false, fromX, toX);
}

// The mountains and the far forest, for the strip between two seasons (see joins.js).
// getHeightShare makes the mountains rise from the sea, in the join next to summer.
export function drawAutumnFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.farMountainSnow, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawAutumnForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the autumn scene that does not move.
function drawAutumnLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.farMountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawFieldsOfPlace(colors, getHillTopY);
  drawModels(AUTUMN_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(getFarShoreColor(colors, colors.redLeaves[1]));
  drawAutumnHill(colors);
  drawWalkPath(colors, false);
}

export function drawAutumn(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawPlaceWater(colors, autumnLakeShines, time, sky, LAKE_BOTTOM_Y + 6);
  // The ducks swim on the water, behind the land, so the trees and the shore cover them at the edges.
  if (hasWaterInFront()) {
    drawDucks(time, sky, DUCK_WATER_Y);
    drawJumpingFish(time, sky, colors.lakeShine, getFishTopY(), LAKE_BOTTOM_Y - 4);
  }
  // The ferry of Sydney sails along the far shore, behind the land (see ferry.js). It needs open water
  // up to the far shore.
  if (hasWaterToTheHorizon()) {
    drawSydneyFerry(time, sky);
  }
  drawCached("autumn", colors, () => drawAutumnLand(colors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("autumn-trees", colors, () => drawModels(AUTUMN_MODELS, colors, "front"));
  // In a strong wind, the leafy trees sway, so they are drawn in every frame (see trees.js).
  drawModelsEachFrame(AUTUMN_MODELS, colors, time, sky, "front");
  drawSquirrel(time, sky);

  drawFallingThings(fallingLeaves, time, {
    colors: [colors.orangeLeaves[2], colors.redLeaves[2], colors.yellowLeaves[2]],
    size: 3 * FINE_PIXEL,
    fallSpeed: 10,
    windSpeed: 6,
    swayWidth: 4,
  });
  drawPickedModel(AUTUMN_MODELS, colors, time, sky);
}
