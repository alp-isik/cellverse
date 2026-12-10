// The mild winter: the winter scene for a place where snow falls now and then but does not stay, like
// London, Istanbul or Vancouver (see getPlaceSceneRing in season.js). A park by a lake that does not
// freeze: grey water with ducks, bare trees, a holly bush, wet grass, and puddles on the path. On a
// clear, cold night and morning, frost turns the grass white (see weather/frost.js). Snow shows only on
// the far mountain tops.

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
import { makeRandomPoints, pseudoRandom } from "../drawing/math.js";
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
import { drawBush, drawShoreForest, drawShoreLine, makeShoreForestModels } from "../drawing/trees.js";
import { makeBareTreeModel } from "../drawing/bare-trees.js";
import { drawGrassBlades, drawGrassTuft } from "../drawing/grass.js";
import { drawSkyline } from "../places/skyline.js";
import { drawPuddles, drawWalkPath } from "../drawing/walk-path.js";
import { drawDucks } from "../life/animals.js";
import { BENCH_BOX, BENCH_COLORS, drawBench } from "../drawing/bench.js";
import { ROAD_COLORS } from "../drawing/far-fields.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawPlaceWater,
  drawSeaShore,
  getPlaceWaterColors,
  hasWaterInFront,
  getFarShoreColor,
} from "../drawing/water-kinds.js";

// Daytime colors. At other times of day, the sky tint mixes into them. They are muted and grey, for a
// damp winter day.
export const MILD_WINTER_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  farMountain: "#a4adbf",
  mountain: "#7f8a9e",
  mountainSnow: "#e6ebf2",
  // Open water, grey-blue, with a pale shine.
  lake: ["#7d90a4", "#708498", "#64788d"],
  lakeShine: "#b8c6d4",
  // By the sea (see water-kinds.js): grey-green open sea, and the rocky shore.
  sea: ["#6e8494", "#627888", "#566c7c"],
  seaShine: "#b0c0cc",
  ...SEA_SHORE_COLORS,
  // The fields of a place by a river or with no water near (see water-kinds.js), wet and dull:
  // ploughed mud, grey-green pasture, winter wheat and old grass. The even ones have furrows in
  // farFieldStripes.
  farFields: ["#6e5a48", "#7e8e64", "#6a8a54", "#8a9470"],
  farFieldStripes: ["#584838", "#7e8e64", "#56744a", "#8a9470"],
  hedge: "#48443e",
  hedgeLight: "#6e6a5e",
  farFieldHaze: "#a4adbf",
  ...ROAD_COLORS,
  farRoad: "#8c857b",
  // Winter grass: dull olive green, wet and flat.
  meadowLight: "#9ca67c",
  meadow: ["#6f7c54", "#65714c", "#5a6644"],
  grass: "#4f5a3a",
  grassTuft: ["#4e5434", "#7a7a4c", "#a8a274"],
  // The ice crystals of the frost, which catch the light (see weather/frost.js).
  frostSparkle: "#f4f8fc",
  // Old leaves from autumn, dark and wet. The bench uses them too (see bench.js).
  fallenLeaves: ["#6a4a30", "#5a3e2a", "#7a5a3a"],
  // A wet gravel path, with puddles that show the grey sky (see walk-path.js).
  walkPath: "#8c857b",
  walkPathEdge: "#615b54",
  walkPathMark: "#b3ada4",
  puddle: "#7f8e9e",
  puddleShine: "#c4d0dc",
  pathLightPost: "#3a3632",
  // The bare forest on the far shore is a brown-purple haze of twigs, with a few dark evergreens.
  farBareTrees: ["#4c4250", "#625764", "#7a7078"],
  farBareTreesWarm: ["#54463e", "#6c5c50", "#847466"],
  farEvergreen: ["#2a3a32", "#3a4c42", "#52645a"],
  // The bare trees in front: grey-brown bark, wet and dark (see bare-trees.js).
  trunkLight: "#857a70",
  trunk: "#5a4f48",
  trunkShade: "#3c3430",
  bark: "#2a2420",
  twig: "#4a403c",
  twigHaze: "#7c747a",
  // The holly bush: dark shiny leaves and red berries.
  holly: ["#1e3a2a", "#2e5a3c", "#4a7a52"],
  berry: "#c8323a",
  ...BENCH_COLORS,
};

// All scenes have their shore at about y 140, so the shore stays level from scene to scene.
const LAWN_TOP_Y = 140;
// The ducks swim here, the bottom of their bodies, like on the autumn lake.
const DUCK_WATER_Y = 133;

// The holly bushes: { x, groundY, radius }.
const HOLLY_BUSHES = [
  { x: 122, groundY: 158, radius: 4 },
  { x: 200, groundY: 156, radius: 3 },
];

// The parts of the mild winter, in the order they are drawn (see models.js). The trees stand where the
// trees of autumn stand, so none stands on the walk path or covers the people.
export const MILD_WINTER_MODELS = [
  ...makeShoreForestModels(getFarForestColors, 4),
  ...HOLLY_BUSHES.map((bush, i) => makeHollyModel(`holly ${i + 1}`, bush)),
  makeModel("bench", BENCH_BOX, drawBench),
  makeBareTreeModel("bare tree 1", 20, 172, 81),
  makeBareTreeModel("bare tree 2", 62, 168, 56),
  makeBareTreeModel("bare tree 3", 262, 170, 60),
  makeBareTreeModel("bare tree 4", 300, 172, 84),
  makeBareTreeModel("small bare tree 1", 98, 172, 34),
  makeBareTreeModel("small bare tree 2", 230, 172, 36),
];

const lakeShines = makeRandomPoints(20, HORIZON_Y + 6, LAWN_TOP_Y - 4, 551);
// The frost sparkles on the grass. A part of them shows, by how much frost there is.
const frostSparkles = makeRandomPoints(520, LAWN_TOP_Y + 2, HEIGHT, 552);
const fallenLeaves = makeRandomPoints(35, LAWN_TOP_Y + 6, HEIGHT, 554);
// Winter grass is short, so it has fewer blades than the lawns of spring and summer.
const grassBlades = makeRandomPoints(180 * PIXELS_PER_STEP, LAWN_TOP_Y + 4, HEIGHT, 555);

// The top edge of the grass goes gently up and down, a bit other than in the other scenes.
export function getParkTopY(x) {
  return LAWN_TOP_Y + toFinePixel(Math.sin(x * 0.028 + 4) * 3);
}

// The grass in front of the lake. Its top edge catches the light.
// getTopY gives the top edge at x. A join passes its own, so the edges of two scenes meet.
function drawWinterGrass(colors, fromX = 0, toX = WIDTH, getTopY = getParkTopY) {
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

// The colors of the far forest: mostly bare trees, one tree in four an evergreen.
function getFarForestColors(colors) {
  return [colors.farBareTrees, colors.farBareTreesWarm, colors.farBareTrees, colors.farEvergreen];
}

// A holly bush with a few red berries. The box takes in the whole round bush.
function makeHollyModel(name, bush) {
  const box = { left: bush.x - bush.radius - 1, top: bush.groundY - 2 * bush.radius - 1, width: 2 * bush.radius + 2, height: 2 * bush.radius + 1 };
  const drawHolly = (colors) => {
    drawBush(bush.x, bush.groundY, bush.radius, colors.holly);
    ctx.fillStyle = colors.berry;
    for (let i = 0; i < bush.radius * 2; i++) {
      const dx = (pseudoRandom(bush.x + i, 557) - 0.5) * 1.4 * bush.radius;
      const dy = (pseudoRandom(bush.x + i, 558) - 0.5) * 1.4 * bush.radius;
      ctx.fillRect(toFinePixel(bush.x + dx), toFinePixel(bush.groundY - bush.radius + dy), FINE_PIXEL, FINE_PIXEL);
    }
    drawGrassTuft(bush.x, bush.groundY, 2 * bush.radius + 2, colors.grassTuft);
  };
  return makeModel(name, box, drawHolly);
}

// The grass blades, the wet leaves and the frost sparkles. A join gives its own points (see
// drawMildWinterBase). colors.frostShare is set when there is frost (see addFrost in frost.js).
function drawGroundDetails(colors, points = { blades: grassBlades, leaves: fallenLeaves, sparkles: frostSparkles }) {
  drawGrassBlades(points.blades, colors.grassTuft);
  points.leaves.forEach((leaf, i) => {
    ctx.fillStyle = colors.fallenLeaves[i % colors.fallenLeaves.length];
    ctx.fillRect(leaf.x, leaf.y, 2 * FINE_PIXEL, FINE_PIXEL);
  });
  if (colors.frostShare === undefined) {
    return;
  }
  // The list is in a random order, so its first part is spread over the whole grass.
  const sparkleCount = Math.round(points.sparkles.length * colors.frostShare);
  ctx.fillStyle = colors.frostSparkle;
  points.sparkles.slice(0, sparkleCount).forEach((sparkle) => ctx.fillRect(sparkle.x, sparkle.y, FINE_PIXEL, FINE_PIXEL));
}

// The water and the grass, without the trees, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the grass.
// getWaterTopY gives where the water starts, for the rocks of a sea shore.
export function drawMildWinterBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getPlaceWaterColors(colors), LAWN_TOP_Y + 6, fromX, toX);
  drawWinterGrass(colors, fromX, toX, getGroundTopY);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  // The ground details go on into the join, and fade out with this side of it.
  drawGroundDetails(colors, {
    blades: getPointsInStrip(grassBlades, fromX, toX, getGroundTopY),
    leaves: getPointsInStrip(fallenLeaves, fromX, toX, getGroundTopY),
    sparkles: getPointsInStrip(frostSparkles, fromX, toX, getGroundTopY),
  });
  drawWalkPath(colors, false, fromX, toX);
}

// The mountains, the far forest and the skyline, for the strip between two scenes (see joins.js).
export function drawMildWinterFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawShoreForest(getFarForestColors(colors), getFarShoreColor(colors, colors.farBareTrees[0]), fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the mild winter that does not move.
function drawMildWinterLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawFieldsOfPlace(colors, getParkTopY);
  drawModels(MILD_WINTER_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(getFarShoreColor(colors, colors.farBareTrees[0]));
  drawWinterGrass(colors);
  drawSeaShore(colors, 0, WIDTH, getParkTopY);
  drawGroundDetails(colors);
  drawWalkPath(colors, false);
  // The path is wet in a mild winter, so it has puddles also when it does not rain.
  drawPuddles(colors);
}

export function drawMildWinter(colors, time, sky) {
  // The water does not freeze, so it moves and is drawn in every frame. The land covers its edges.
  drawPlaceWater(colors, lakeShines, time, sky, LAWN_TOP_Y + 6);
  if (hasWaterInFront()) {
    drawDucks(time, sky, DUCK_WATER_Y);
  }
  drawCached("mildWinter", colors, () => drawMildWinterLand(colors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("mildWinter-trees", colors, () => drawModels(MILD_WINTER_MODELS, colors, "front"));
  // In a strong wind, the bare trees sway, so they are drawn in every frame (see bare-trees.js).
  drawModelsEachFrame(MILD_WINTER_MODELS, colors, time, sky, "front");
  drawPickedModel(MILD_WINTER_MODELS, colors, time, sky);
}
