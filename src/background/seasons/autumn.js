// Autumn: the view from a hill over a lake, with colorful trees and falling leaves.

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
import { drawFallingThings } from "../drawing/falling.js";
import { drawDucks, drawJumpingFish, drawSquirrel } from "../life/animals.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { drawSydneyFerry } from "../world/ferry.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const AUTUMN_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  farMountain: "#9fb0dc",
  farMountainSnow: "#e8ecf4",
  mountain: "#7189c8",
  lake: ["#5f8fc4", "#4f7fb6", "#4472a8"],
  lakeShine: "#8fb5dd",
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
  // The park bench: wooden slats with a light top edge and a dark underside, on dark iron ends.
  benchLight: "#8a5a36",
  bench: "#5a3a26",
  benchShade: "#3a2416",
  benchIron: "#26221f",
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
  makeModel("bench", { left: 155, top: 163, width: 14, height: 7 }, drawBench),
  makeAutumnTreeModel("orange tree 1", 20, 172, 81, "orangeLeaves"),
  makeAutumnTreeModel("yellow tree", 62, 168, 56, "yellowLeaves"),
  makeAutumnTreeModel("red tree", 262, 170, 60, "redLeaves"),
  makeAutumnTreeModel("orange tree 2", 300, 172, 84, "orangeLeaves"),
  // Added on 2026-11-21. A seeded random plans their leaves, so the other random parts of the
  // scene (like the lake shines) stay the same. They stand behind the walk path (see walk-path.js),
  // so they do not stand on it or cover the people.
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
  drawShoreForest(getAutumnForestColors(colors), colors.redLeaves[1], fromX, toX);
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

// A park bench seen from behind, facing the lake: 2 wooden slats on the backrest, the edge of the seat
// under them, and dark iron ends with an armrest and feet. A few fallen leaves lie on it, and a grass
// tuft grows at each leg. It is 1.8 m wide and 0.9 m tall, on the scale of sizes.js.
const BENCH = { left: 155, width: 14, backTopY: 163, seatY: 167, groundY: 170 };

export function drawBench(colors) {
  const right = BENCH.left + BENCH.width;

  // The iron ends: a post from the backrest down to the ground, a foot, and an armrest to the front.
  ctx.fillStyle = colors.benchIron;
  [BENCH.left + 1.5, right - 2.5].forEach((postX) => {
    ctx.fillRect(postX, BENCH.backTopY - FINE_PIXEL, 1, BENCH.groundY - BENCH.backTopY + FINE_PIXEL);
    ctx.fillRect(postX - FINE_PIXEL, BENCH.groundY - FINE_PIXEL, 2, FINE_PIXEL);
    ctx.fillRect(postX - FINE_PIXEL, BENCH.seatY - 1.5, 2, FINE_PIXEL);
  });

  // The seat's back edge shows under the backrest, a bit lighter, because its top catches the light.
  ctx.fillStyle = colors.bench;
  ctx.fillRect(BENCH.left + 1, BENCH.seatY, BENCH.width - 2, 1);
  ctx.fillStyle = colors.benchLight;
  ctx.fillRect(BENCH.left + 1, BENCH.seatY, BENCH.width - 2, FINE_PIXEL);

  // 2 slats on the backrest. Each has a light top edge and a dark underside.
  [BENCH.backTopY, BENCH.backTopY + 2].forEach((slatY) => {
    ctx.fillStyle = colors.bench;
    ctx.fillRect(BENCH.left, slatY, BENCH.width, 1.5);
    ctx.fillStyle = colors.benchLight;
    ctx.fillRect(BENCH.left, slatY, BENCH.width, FINE_PIXEL);
    ctx.fillStyle = colors.benchShade;
    ctx.fillRect(BENCH.left, slatY + 1, BENCH.width, FINE_PIXEL);
  });

  // A few fallen leaves on the top slat and on the seat.
  ctx.fillStyle = colors.fallenLeaves[0];
  ctx.fillRect(BENCH.left + 3, BENCH.backTopY - FINE_PIXEL, 1, FINE_PIXEL);
  ctx.fillStyle = colors.fallenLeaves[1];
  ctx.fillRect(BENCH.left + 10, BENCH.backTopY - FINE_PIXEL, 1, FINE_PIXEL);
  ctx.fillStyle = colors.fallenLeaves[2];
  ctx.fillRect(BENCH.left + 6, BENCH.seatY - FINE_PIXEL, 1, FINE_PIXEL);

  drawGrassTuft(BENCH.left + 2, BENCH.groundY, 6, colors.grassTuft);
  drawGrassTuft(right - 3, BENCH.groundY, 6, colors.grassTuft);
}

// A birch with a grass tuft at its foot. name must be different for each model in the season.
// leafColors names the leaf colors in AUTUMN_COLORS.
function makeAutumnTreeModel(name, x, baseY, height, leafColors) {
  return makeStrokeTreeModel(name, x, baseY, height, (colors) => colors[leafColors]);
}

// The lake and the hill, without the details, for the strip between two seasons (see joins.js).
// getGroundTopY gives the top edge of the hill.
export function drawAutumnBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, LAKE_BOTTOM_Y + 6, fromX, toX);
  drawAutumnHillGround(colors, fromX, toX, getGroundTopY);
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
  drawModels(AUTUMN_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(colors.redLeaves[1]);
  drawAutumnHill(colors);
  drawWalkPath(colors, false);
  drawModels(AUTUMN_MODELS, colors, "front");
}

export function drawAutumn(colors, time, sky) {
  // The lake moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawLake(colors.lake, colors.lakeShine, autumnLakeShines, time, sky, LAKE_BOTTOM_Y + 6);
  // The ducks swim on the lake, behind the land, so the trees and the shore cover them at the edges.
  drawDucks(time, sky, DUCK_WATER_Y);
  drawJumpingFish(time, sky, colors.lakeShine, HORIZON_Y + 10, LAKE_BOTTOM_Y - 4);
  // The ferry of Sydney sails along the far shore, behind the land (see ferry.js).
  drawSydneyFerry(time, sky);
  drawCached("autumn", colors, () => drawAutumnLand(colors));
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
