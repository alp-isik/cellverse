// The summer lake: summer at a place away from the sea, like Ås (see getPlaceSceneRing in season.js).
// The beach needs the sea, so an inland place gets this in its place. By a river or with no water
// near, the river or fields take the place of the lake (see water-kinds.js). By a lake: deep summer blue, a
// meadow with summer flowers, leafy trees, the park bench, a wooden jetty out into the lake and water
// lilies along the shore.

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
import { makeRandomPoints, pseudoRandom, withSeededRandom } from "../drawing/math.js";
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
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { SUMMER_FIREFLY_COUNT, drawButterflies, drawFireflies, drawJumpingFish } from "../life/animals.js";
import { BENCH_BOX, BENCH_COLORS, drawBench, isBehindBench } from "../drawing/bench.js";
import { getStepsPerMeter } from "../drawing/sizes.js";
import { ROAD_COLORS } from "../drawing/far-fields.js";
import {
  drawFieldsOfPlace,
  drawPlaceWater,
  getFishTopY,
  getShownWaterKind,
  hasWaterInFront,
  getFarShoreColor,
} from "../drawing/water-kinds.js";

// The fields of summer by a river or with no water near (see water-kinds.js): golden wheat, green
// pasture, pale barley, deep green crops and cut hay. The even ones have furrows in farFieldStripes.
// The other summer scenes use them too, for a join next to fields.
export const SUMMER_FIELD_COLORS = {
  farFields: ["#e0c05a", "#6aae48", "#d8d07c", "#4e9a3c", "#c8bc6c", "#5ca444"],
  farFieldStripes: ["#c4a440", "#6aae48", "#bcb460", "#4e9a3c", "#aca052", "#5ca444"],
  hedge: "#2c662c",
  hedgeLight: "#5c9c3c",
  farFieldHaze: "#9ab4d4",
  ...ROAD_COLORS,
  // Round straw bales on the field after the harvest.
  strawBale: ["#a88a3a", "#d8b85a", "#f0dc8a"],
};

// Daytime colors. At other times of day, the sky tint mixes into them.
export const SUMMER_LAKE_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  ...SUMMER_FIELD_COLORS,
  // Green-blue hills in the summer haze. Only the far row keeps a little snow on its highest peaks.
  farMountain: "#9ab4d4",
  mountain: "#6f9a9a",
  mountainSnow: "#f2f5fb",
  // A deeper blue than the spring lake: a warm, clear summer day.
  lake: ["#4f9ad8", "#428ccc", "#377ebe"],
  lakeShine: "#a4d4f6",
  // A full summer meadow, deeper green than spring.
  meadowLight: "#94d456",
  meadow: ["#56a640", "#4c983a", "#428a34"],
  grass: "#3e7e30",
  // The path where the people walk (see walk-path.js): its fill, its 2 edges and the small marks on it.
  walkPath: "#c8ac7c",
  walkPathEdge: "#9c8058",
  walkPathMark: "#e4d6b4",
  puddle: "#7f8c98",
  puddleShine: "#c8d4e0",
  pathLightPost: "#3a3e44",
  grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  // Summer meadow flowers: white daisies, yellow buttercups, blue cornflowers and purple clover.
  flowers: ["#ffffff", "#ffd84d", "#5a8cf0", "#b46cd8"],
  // The forest on the far shore, in full leaf. About one tree in four is a lighter green.
  farBush: ["#2a643a", "#468c44", "#7ab85a"],
  farBushLight: ["#3c7a3a", "#6aa84a", "#a2d066"],
  trunkLight: "#a88466",
  trunk: "#76543c",
  trunkShade: "#4c3424",
  bark: "#3a2618",
  // Leafy summer trees, from dark to light, like the trees of the bay.
  leafyTree: ["#1f5424", "#367e30", "#5fae3a", "#a6d84a"],
  // The park bench, the same in every season (see bench.js). In summer a few green leaves lie on it.
  ...BENCH_COLORS,
  fallenLeaves: ["#5fae3a", "#a6d84a", "#367e30"],
  // The wooden jetty: grey, sun-bleached planks with faint gaps, a shaded right edge, dark posts in the
  // water, and its shadow on the water to the right.
  jettyLight: "#c4b49a",
  jetty: "#a8967a",
  jettyGap: "#968468",
  jettyShade: "#6e5e4a",
  jettyPost: "#4a3c2e",
  jettyShadow: "#2f6ea6",
  // The water lilies: green pads with a light edge, and white or pink flowers.
  lilyPad: "#3f8a3a",
  lilyPadLight: "#6cb04e",
  lilyFlowers: ["#ffffff", "#ffb4d0"],
};

// All scenes have their shore at about y 140, so the shore stays level from scene to scene.
const MEADOW_TOP_Y = 140;

// The jetty goes straight out from the shore, away from us, so it gets narrower toward its far end.
// x is its middle. It is 2 m wide, on the scale of sizes.js.
const JETTY = { x: 210, nearY: 141, farY: 129, widthMeters: 1.6 };
// Each plank is about this many grid steps deep, at the near end. Planks further out look thinner.
const PLANK_STEPS = 1.5;
// A post stands on each side of the jetty every this many grid steps, from the far end in.
const POST_STEPS = 4;

// The water lilies along the shore, left of the jetty and right of it: { x, y, width } in grid steps.
// They lie close to the shore, where the water is shallow and calm. Every third one has a flower.
const LILY_PADS = [
  { x: 112, y: 134, width: 3 },
  { x: 117, y: 135.5, width: 2.5 },
  { x: 121.5, y: 133.5, width: 2 },
  { x: 126, y: 135, width: 3 },
  { x: 131, y: 134, width: 2 },
  { x: 134.5, y: 136, width: 2.5 },
  { x: 140, y: 134.5, width: 3 },
  { x: 182, y: 135, width: 2.5 },
  { x: 186.5, y: 134, width: 2 },
  { x: 190, y: 135.5, width: 3 },
  { x: 229, y: 134, width: 2.5 },
  { x: 233, y: 135, width: 2 },
];

// The parts of the summer lake, in the order they are drawn (see models.js). The trees, tufts and the
// bench stand where they stand in spring, so none stands on the walk path or covers the people.
export const SUMMER_LAKE_MODELS = [
  ...makeShoreForestModels(getSummerLakeForestColors, 4),
  // The lilies and the jetty lie on the water, in the far layer, so the meadow covers their near edge.
  makeModel("water lilies", { left: 110, top: 132, width: 126, height: 5 }, drawWaterLiliesOnLake, "far"),
  makeModel("jetty", getJettyBox(), drawJettyOnWater, "far"),
  makeLeafyTreeModel("leafy tree 1", 24, 172, 79),
  makeLeafyTreeModel("leafy tree 2", 66, 166, 54),
  makeLeafyTreeModel("leafy tree 3", 258, 168, 58),
  makeLeafyTreeModel("leafy tree 4", 298, 172, 83),
  makeSummerLakeTuftModel("tuft 1", 120, 152),
  makeModel("bench", BENCH_BOX, drawBench),
  makeSummerLakeTuftModel("tuft 2", 138, 170),
  makeSummerLakeTuftModel("tuft 3", 196, 166),
  makeSummerLakeTuftModel("tuft 4", 222, 152),
  // A seeded random plans their leaves, so the other random parts of the scene stay the same.
  withSeededRandom(41, () => makeLeafyTreeModel("small leafy tree 1", 104, 172, 34)),
  withSeededRandom(42, () => makeLeafyTreeModel("small leafy tree 2", 238, 172, 32)),
];

const lakeShines = makeRandomPoints(20, HORIZON_Y + 6, MEADOW_TOP_Y - 4, 401);
const flowers = makeRandomPoints(80, MEADOW_TOP_Y + 6, HEIGHT - 1, 402);
// Butterflies of a summer meadow (see animals.js). They land only on flowers the bench does not hide.
const LAKE_BUTTERFLIES = ["commonBlue", "smallTortoiseshell", "smallWhite"];
const butterflyFlowers = flowers.filter((flower) => !isBehindBench(flower));
const grassBlades = makeRandomPoints(375 * PIXELS_PER_STEP, MEADOW_TOP_Y + 4, HEIGHT, 403);

// The top edge of the meadow goes gently up and down, a bit other than spring and the bay.
export function getSummerLakeMeadowTopY(x) {
  return MEADOW_TOP_Y + toFinePixel(Math.sin(x * 0.028 + 3) * 3);
}

// The meadow in front of the lake. Its top edge catches the light.
// getTopY gives the top edge at x. A join passes its own, so the edges of two scenes meet.
function drawMeadow(colors, fromX = 0, toX = WIDTH, getTopY = getSummerLakeMeadowTopY) {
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

function getSummerLakeForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.farBushLight];
}

// The far forest for a join. The scene itself draws it as models.
function drawSummerLakeForest(colors, fromX, toX) {
  drawShoreForest(getSummerLakeForestColors(colors), getFarShoreColor(colors, colors.farBush[0]), fromX, toX);
}

function makeLeafyTreeModel(name, x, baseY, height) {
  return makeStrokeTreeModel(name, x, baseY, height, (colors) => colors.leafyTree);
}

// A grass tuft 10 steps wide. Its box takes in the dark patch and the blades (see drawGrassTuft).
function makeSummerLakeTuftModel(name, x, y) {
  const box = { left: x - 8, top: y - 4, width: 16, height: 6 };
  return makeModel(name, box, (colors) => drawGrassTuft(x, y, 10, colors.grassTuft));
}

// The half width of the jetty at a y, in grid steps on the fine grid: 1 m at the scale of that y.
function getJettyHalfWidth(y) {
  return toFinePixel((JETTY.widthMeters / 2) * getStepsPerMeter(y));
}

function getJettyBox() {
  const halfWidth = getJettyHalfWidth(JETTY.nearY);
  // The box takes in the posts on the left and the shadow on the right.
  return { left: JETTY.x - halfWidth - FINE_PIXEL, top: JETTY.farY, width: 2 * halfWidth + 1.5, height: JETTY.nearY - JETTY.farY + 3 };
}

// The wooden jetty, seen from the shore: a deck of planks across it, narrower toward the far end. The
// light comes from the left, so the right edge of the deck is in shade, and the deck throws a thin
// shadow on the water to its right. Dark posts stand in the water along both sides. The meadow covers
// its near end.
function drawJetty(colors) {
  const farHalfWidth = getJettyHalfWidth(JETTY.farY);

  // The shadow of the deck on the water, to its right, away from the light.
  for (let y = JETTY.farY + 1; y < JETTY.nearY + 2; y += FINE_PIXEL) {
    ctx.fillStyle = colors.jettyShadow;
    ctx.fillRect(JETTY.x + getJettyHalfWidth(y), y, 1, FINE_PIXEL);
  }

  // The posts on both sides, a bit lower than the deck, standing in the water.
  ctx.fillStyle = colors.jettyPost;
  for (let y = JETTY.farY + 1; y < JETTY.nearY; y += POST_STEPS) {
    const halfWidth = getJettyHalfWidth(y);
    ctx.fillRect(JETTY.x - halfWidth - FINE_PIXEL, y, FINE_PIXEL, 1.5);
    ctx.fillRect(JETTY.x + halfWidth, y, FINE_PIXEL, 1.5);
  }

  // The deck, one fine row at a time. A plank gap comes every PLANK_STEPS, scaled down with the distance.
  let nextGapY = JETTY.farY + 1;
  for (let y = JETTY.farY; y < JETTY.nearY + 2; y += FINE_PIXEL) {
    const halfWidth = getJettyHalfWidth(y);
    const left = JETTY.x - halfWidth;
    const width = 2 * halfWidth;
    ctx.fillStyle = colors.jetty;
    if (y >= nextGapY) {
      ctx.fillStyle = colors.jettyGap;
      nextGapY = y + toFinePixel(PLANK_STEPS * getStepsPerMeter(y) / getStepsPerMeter(JETTY.nearY)) + FINE_PIXEL;
    }
    ctx.fillRect(left, y, width, FINE_PIXEL);
    // The left edge catches the light, the right edge is in shade.
    ctx.fillStyle = colors.jettyLight;
    ctx.fillRect(left, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.jettyShade;
    ctx.fillRect(left + width - FINE_PIXEL, y, FINE_PIXEL, FINE_PIXEL);
  }

  // The far edge of the deck: the end of the planks catches the light.
  ctx.fillStyle = colors.jettyLight;
  ctx.fillRect(JETTY.x - farHalfWidth, JETTY.farY, 2 * farHalfWidth, FINE_PIXEL);
  ctx.fillStyle = colors.jettyShade;
  ctx.fillRect(JETTY.x - farHalfWidth, JETTY.farY + FINE_PIXEL, 2 * farHalfWidth, FINE_PIXEL);
}

// The jetty stands on a lake or a river, not on the fields.
function drawJettyOnWater(colors) {
  if (hasWaterInFront()) {
    drawJetty(colors);
  }
}

// Water lilies grow in the calm water of a lake, not in a river.
function drawWaterLiliesOnLake(colors) {
  if (getShownWaterKind() === "lake") {
    drawWaterLilies(colors);
  }
}

// The water lilies: each pad is a flat green oval with a light top edge and a notch, and every third
// one has a small flower in the middle.
function drawWaterLilies(colors) {
  LILY_PADS.forEach((pad, i) => {
    ctx.fillStyle = colors.lilyPad;
    ctx.fillRect(pad.x, pad.y, pad.width, 1);
    ctx.fillRect(pad.x + FINE_PIXEL, pad.y - FINE_PIXEL, pad.width - 1, FINE_PIXEL);
    ctx.fillStyle = colors.lilyPadLight;
    ctx.fillRect(pad.x + FINE_PIXEL, pad.y - FINE_PIXEL, pad.width - 1, FINE_PIXEL);
    // The notch: a pad is a circle with a slit to its middle.
    const notchX = pad.x + toFinePixel(pad.width * (0.3 + 0.4 * pseudoRandom(i, 47)));
    ctx.fillStyle = colors.lake[1];
    ctx.fillRect(notchX, pad.y + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    if (i % 3 === 0) {
      ctx.fillStyle = colors.lilyFlowers[(i / 3) % colors.lilyFlowers.length];
      ctx.fillRect(pad.x + toFinePixel(pad.width / 2) - FINE_PIXEL, pad.y - 1, 1, 1);
    }
  });
}

// The water and the meadow, without the details, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the meadow.
export function drawSummerLakeBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, MEADOW_TOP_Y + 6, fromX, toX);
  drawMeadow(colors, fromX, toX, getGroundTopY);
  // The grass and the flowers go on into the join, and fade out with this side of it.
  const stripBlades = getPointsInStrip(grassBlades, fromX, toX, getGroundTopY);
  const stripFlowers = getPointsInStrip(flowers, fromX, toX, getGroundTopY);
  drawMeadowDetails(colors, stripBlades, stripFlowers);
  drawWalkPath(colors, false, fromX, toX);
}

// The mountains, the far forest and the skyline, for the strip between two scenes (see joins.js).
// getHeightShare makes the mountains sink into the sea, in the join next to the beach.
export function drawSummerLakeFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawSummerLakeForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// The grass blades and the flowers of the meadow. A join gives its own points (see drawSummerLakeBase).
function drawMeadowDetails(colors, blades = grassBlades, flowerPoints = flowers) {
  drawGrassBlades(blades, colors.grassTuft);

  // Each flower is a colored dot on a green stem.
  flowerPoints.forEach((flower, i) => {
    ctx.fillStyle = colors.grass;
    ctx.fillRect(flower.x, flower.y + 1, 1, 1);
    ctx.fillStyle = colors.flowers[i % colors.flowers.length];
    ctx.fillRect(flower.x, flower.y, 1, 1);
  });
}

// Everything in the summer lake that does not move.
function drawSummerLakeLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawFieldsOfPlace(colors, getSummerLakeMeadowTopY);
  drawModels(SUMMER_LAKE_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(getFarShoreColor(colors, colors.farBush[0]));
  drawMeadow(colors);
  drawMeadowDetails(colors);
  drawWalkPath(colors, false);
}

export function drawSummerLake(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawPlaceWater(colors, lakeShines, time, sky, MEADOW_TOP_Y + 6);
  if (hasWaterInFront()) {
    drawJumpingFish(time, sky, colors.lakeShine, getFishTopY(), MEADOW_TOP_Y - 4);
  }
  drawCached("summerLake", colors, () => drawSummerLakeLand(colors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("summerLake-trees", colors, () => drawModels(SUMMER_LAKE_MODELS, colors, "front"));
  // In a strong wind, the leafy trees sway, so they are drawn in every frame (see trees.js).
  drawModelsEachFrame(SUMMER_LAKE_MODELS, colors, time, sky, "front");

  drawButterflies(LAKE_BUTTERFLIES, time, sky, butterflyFlowers);
  // Fireflies on warm nights, like on the beach.
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
  drawPickedModel(SUMMER_LAKE_MODELS, colors, time, sky);
}
