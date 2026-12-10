// The rainforest bay: a summer scene for a place with summer all year, after the beach, the bay and the
// harbour (see getPlaceSceneRing in season.js). Deep green jungle hills with mist low on them, a dark
// jungle on the far shore with the skyline in front, green water, and a jungle floor with a red earth
// path, a big jungle tree, banana plants with split leaves, ferns and red heliconia flowers.

import { FINE_PIXEL, HEIGHT, HORIZON_Y, PIXELS_PER_STEP, WIDTH, ctx, drawCached, toFinePixel, worldOffsetX } from "../drawing/canvas.js";
import { makeRandomPoints } from "../drawing/math.js";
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
import { drawGrassBlades } from "../drawing/grass.js";
import { metersToSteps } from "../drawing/sizes.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { SUMMER_FIREFLY_COUNT, drawButterflies, drawFireflies } from "../life/animals.js";
import { SUMMER_FIELD_COLORS } from "./summer-lake.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const RAINFOREST_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // The fields for a join next to a scene with fields (see water-kinds.js).
  ...SUMMER_FIELD_COLORS,
  // Jungle hills: deep green near, pale and blue in the mist far away.
  farMountain: "#7fa294",
  mountain: "#3f7a52",
  // The mist that lies low on the hills.
  mist: "#e4ece8",
  // Green water, as in a jungle bay.
  lake: ["#3f8f88", "#347e78", "#2a6d68"],
  lakeShine: "#9ad0c4",
  farBush: ["#1c4a2a", "#2f6a34", "#4f8a40"],
  farBushLight: ["#24562c", "#447e38", "#78aa4a"],
  // The jungle floor.
  meadowLight: "#6aa84a",
  meadow: ["#3f7f34", "#367030", "#2c602a"],
  grassTuft: ["#24502a", "#3f8034", "#6aa84a"],
  // A path of red tropical earth (see walk-path.js).
  walkPath: "#b0643c",
  walkPathEdge: "#844628",
  walkPathMark: "#c8825a",
  puddle: "#7a5a48",
  puddleShine: "#c8a890",
  pathLightPost: "#3a3e44",
  // The banana plants: a green stem of leaf sheaths with dry brown ones low down, big leaves with a light
  // upper half, fine veins across, dark edges and a pale middle rib, and an old brown leaf that hangs down.
  bananaStem: "#6a8a3a",
  bananaStemLight: "#8aaa4a",
  bananaStemShade: "#4a6a2a",
  bananaSheath: "#8a6a3a",
  bananaLeaf: "#3f9a3a",
  bananaLeafLight: "#6cc04a",
  bananaLeafVein: "#5aae42",
  bananaLeafDark: "#2c7a2e",
  bananaLeafRib: "#c4e48a",
  bananaLeafOld: "#8a7a3a",
  bananaLeafOldDark: "#6a5a2a",
  fern: "#2f7a30",
  fernLight: "#5aa83e",
  // The big jungle tree: a pale trunk and dark, dense leaves.
  trunkLight: "#b8a888",
  trunk: "#8a7a5e",
  trunkShade: "#5a4e3a",
  bark: "#3e3628",
  jungleTree: ["#14401e", "#24602a", "#3f8434", "#6aaa44"],
  heliconia: "#e0402e",
  heliconiaTip: "#f2c23a",
};

// All scenes have their shore at about y 140, so the shore stays level from scene to scene.
const FLOOR_TOP_Y = 140;
// Tropical butterflies (see animals.js).
const RAINFOREST_BUTTERFLIES = ["morpho", "sulphur", "julia"];

// The banana plants: where the stem stands, its height in meters, and its leaves. Each leaf leaves the
// top of the stem at an angle (0 is to the right, minus is up), with a length as a share of the plant's
// height, and droops this many grid steps at its tip.
const BIG_BANANA_LEAVES = [
  { angle: 2.85, lengthShare: 0.5, droop: 10 },
  { angle: 0.2, lengthShare: 0.52, droop: 10 },
  { angle: -2.45, lengthShare: 0.58, droop: 8 },
  { angle: -0.65, lengthShare: 0.6, droop: 8 },
  { angle: -1.95, lengthShare: 0.5, droop: 4 },
  { angle: -1.2, lengthShare: 0.52, droop: 4 },
];
// A grown banana plant is 5 to 7 m tall.
const BANANA_PLANTS = [
  { name: "banana plant", x: 84, groundY: 166, meters: 5.5, leaves: BIG_BANANA_LEAVES },
  { name: "big banana plant", x: 290, groundY: 174, meters: 7, leaves: BIG_BANANA_LEAVES },
  { name: "small banana plant", x: 250, groundY: 158, meters: 3.5, leaves: BIG_BANANA_LEAVES.slice(0, 4) },
];

// The parts of the rainforest bay, in the order they are drawn (see models.js). They stand off the walk
// path, like the trees of the other scenes.
export const RAINFOREST_MODELS = [
  ...makeShoreForestModels(getRainforestForestColors, 4),
  // Small ferns along the water's edge, then bigger ones closer to us.
  makeFernModel("edge fern 1", 44, 146, 1.4),
  makeFernModel("edge fern 2", 150, 145, 1.2),
  makeFernModel("edge fern 3", 188, 147, 1.4),
  makeFernModel("edge fern 4", 262, 146, 1.3),
  makeFernModel("fern 1", 112, 157, 2.2),
  makeFernModel("fern 2", 160, 168, 1.8),
  makeFernModel("fern 3", 208, 161, 2.2),
  makeFernModel("fern 4", 244, 153, 2.4),
  makeHeliconiaModel("heliconia 1", 132, 160),
  makeHeliconiaModel("heliconia 2", 226, 167),
  makeStrokeTreeModel("jungle tree", 28, 172, 84, (colors) => colors.jungleTree),
  ...BANANA_PLANTS.map((plant) => makeBananaPlantModel(plant)),
];

const bayShines = makeRandomPoints(20, HORIZON_Y + 6, FLOOR_TOP_Y - 4, 501);
const grassBlades = makeRandomPoints(375 * PIXELS_PER_STEP, FLOOR_TOP_Y + 4, HEIGHT, 502);

// The top edge of the jungle floor goes up and down, a bit more than a lawn.
export function getFloorTopY(x) {
  return FLOOR_TOP_Y + toFinePixel(Math.sin(x * 0.035 + 4) * 3);
}

function getRainforestForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBushLight, colors.farBush];
}

// The far forest for a join. The scene itself draws it as models.
function drawRainforestForest(colors, fromX, toX) {
  drawShoreForest(getRainforestForestColors(colors), colors.farBush[0], fromX, toX);
}

// The mist on the hills: a band on the lower hills, above the skyline, thicker at the bottom, and wisps
// higher up that come and go along the world x, so they go on into a join.
function drawMist(colors, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  ctx.fillStyle = colors.mist;
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const share = getHeightShare(x);
    ctx.globalAlpha = 0.4 * share;
    ctx.fillRect(x, HORIZON_Y - 10, FINE_PIXEL, 4);
    ctx.globalAlpha = 0.22 * share;
    ctx.fillRect(x, HORIZON_Y - 15, FINE_PIXEL, 5);
    const wisp = Math.sin(worldX * 0.04) + Math.sin(worldX * 0.11 + 1);
    if (wisp > 0.6) {
      ctx.globalAlpha = 0.3 * share;
      ctx.fillRect(x, toFinePixel(HORIZON_Y - 22 + Math.sin(worldX * 0.07) * 2), FINE_PIXEL, 2);
    }
  }
  ctx.globalAlpha = 1;
}

// The jungle floor in front of the water. Its top edge catches the light.
// getTopY gives the top edge at x. A join passes its own, so the edges of two scenes meet.
function drawFloor(colors, fromX = 0, toX = WIDTH, getTopY = getFloorTopY) {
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

// A big leaf along a gentle curve, from (baseX, baseY) out at angle, length grid steps long. A short stalk
// comes first, then the blade: an oblong, wide for most of its length. Its width is filled across the
// leaf, so a leaf that points up is as wide as one that points to the side. The half that faces up
// catches the light. Fine veins run across it, its edges are darker, and a pale rib runs along its
// middle, thicker near the stalk. isOld makes it an old brown leaf. hasSlits cuts a few slits into its
// edge, like a banana leaf torn by the wind.
function drawBigLeaf(colors, isOld, baseX, baseY, angle, length, width, droop, hasSlits) {
  const steps = Math.ceil(length / FINE_PIXEL);
  const getRibPoint = (share) => ({
    x: baseX + Math.cos(angle) * length * share,
    y: baseY + Math.sin(angle) * length * share + droop * share * share,
  });
  // The colors of the upper half and the lower half: their face, their veins and their edge.
  let upper = { face: colors.bananaLeafLight, vein: colors.bananaLeafVein, edge: colors.bananaLeaf };
  let lower = { face: colors.bananaLeaf, vein: colors.bananaLeafDark, edge: colors.bananaLeafDark };
  if (isOld) {
    upper = { face: colors.bananaLeafOld, vein: colors.bananaLeafOldDark, edge: colors.bananaLeafOldDark };
    lower = upper;
  }
  for (let step = 0; step <= steps; step++) {
    const share = step / steps;
    const point = getRibPoint(share);
    const next = getRibPoint(Math.min(1, share + 0.01));
    // The direction across the leaf: at a right angle to the rib. normalY < 0 points up.
    const ribLength = Math.hypot(next.x - point.x, next.y - point.y) || 1;
    let normalX = -(next.y - point.y) / ribLength;
    let normalY = (next.x - point.x) / ribLength;
    if (normalY > 0) {
      normalX = -normalX;
      normalY = -normalY;
    }
    // The blade starts after the stalk, the first tenth of the length.
    const bladeShare = Math.max(0, (share - 0.1) / 0.9);
    const halfWidth = (Math.min(1, bladeShare * 4) * Math.min(1, (1 - bladeShare) * 3) * width) / 2;
    const isSlit = hasSlits && step % 9 === 4 && share > 0.3;
    const isVein = step % 3 === 0;
    for (let across = -halfWidth; across <= halfWidth; across += FINE_PIXEL / 2) {
      // A slit cuts the lower half from the edge in.
      if (isSlit && across < -halfWidth * 0.3) {
        continue;
      }
      const half = across > 0 ? upper : lower;
      ctx.fillStyle = half.face;
      if (Math.abs(across) > halfWidth - FINE_PIXEL) {
        ctx.fillStyle = half.edge;
      } else if (isVein) {
        ctx.fillStyle = half.vein;
      }
      ctx.fillRect(toFinePixel(point.x + normalX * across), toFinePixel(point.y + normalY * across), FINE_PIXEL, FINE_PIXEL);
    }
    ctx.fillStyle = isOld ? colors.bananaLeafOldDark : colors.bananaLeafRib;
    ctx.fillRect(toFinePixel(point.x), toFinePixel(point.y), FINE_PIXEL, FINE_PIXEL);
    if (share < 0.5) {
      ctx.fillRect(toFinePixel(point.x + normalX * FINE_PIXEL), toFinePixel(point.y + normalY * FINE_PIXEL), FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// The stem of a banana plant: leaf sheaths wrapped around each other, so it is wider at the bottom.
// Each sheath shows as a slanted line, the left side catches the light, and dry brown sheaths hang
// on its lower part. x is its middle.
function drawBananaStem(colors, x, topY, groundY, height) {
  const topHalfWidth = Math.max(FINE_PIXEL, toFinePixel(height * 0.035));
  const bottomHalfWidth = Math.max(FINE_PIXEL * 2, toFinePixel(height * 0.06));
  for (let y = topY; y < groundY; y += FINE_PIXEL) {
    const share = (y - topY) / (groundY - topY);
    const halfWidth = toFinePixel(topHalfWidth + (bottomHalfWidth - topHalfWidth) * share);
    const left = x - halfWidth;
    ctx.fillStyle = colors.bananaStem;
    ctx.fillRect(left, y, 2 * halfWidth, FINE_PIXEL);
    ctx.fillStyle = colors.bananaStemLight;
    ctx.fillRect(left, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.bananaStemShade;
    ctx.fillRect(left + 2 * halfWidth - FINE_PIXEL * 2, y, FINE_PIXEL * 2, FINE_PIXEL);
    // A sheath edge every few steps: a short line that slants down to the right.
    const sheathStep = Math.round((y - topY) / FINE_PIXEL) % 10;
    if (sheathStep < 3) {
      ctx.fillStyle = colors.bananaStemShade;
      ctx.fillRect(left + FINE_PIXEL * (1 + sheathStep * 2), y, FINE_PIXEL * 2, FINE_PIXEL);
    }
    // Dry brown sheaths on the lower third, in strips on the left side.
    if (share > 0.65 && Math.round(y / FINE_PIXEL) % 4 !== 0) {
      ctx.fillStyle = colors.bananaSheath;
      ctx.fillRect(left, y, FINE_PIXEL * 2, FINE_PIXEL);
    }
  }
}

// A banana plant: a thick stem, an old brown leaf that hangs down along it, and big leaves that leave its
// top. The joins use it too (see joins.js). x is the middle of the stem, height is in grid steps.
export function drawBananaPlant(colors, x, groundY, height, leaves = BIG_BANANA_LEAVES) {
  const topY = toFinePixel(groundY - height * 0.5);
  drawBananaStem(colors, x, topY, groundY, height);
  // The old leaf hangs down on the left of the stem.
  drawBigLeaf(colors, true, x - FINE_PIXEL, topY + FINE_PIXEL, 1.85, height * 0.32, height * 0.1, 0, false);
  leaves.forEach((leaf, index) => {
    const droop = (leaf.droop * height) / 40;
    drawBigLeaf(colors, false, x, topY, leaf.angle, height * leaf.lengthShare, height * 0.22, droop, index % 2 === 1);
  });
}

function makeBananaPlantModel(plant) {
  const height = metersToSteps(plant.meters, plant.groundY);
  const reach = toFinePixel(height * 0.7);
  const box = { left: plant.x - reach, top: plant.groundY - height, width: 2 * reach, height: height };
  return makeModel(plant.name, box, (colors) => drawBananaPlant(colors, plant.x, plant.groundY, height, plant.leaves));
}

// A fern: fronds that arch up and out from one spot, each with short leaflets on both sides, smaller
// toward its tip. meters is its height.
function drawFern(colors, x, groundY, meters) {
  const height = metersToSteps(meters, groundY);
  const frondAngles = [-2.6, -2.2, -1.8, -1.35, -0.95, -0.55];
  frondAngles.forEach((angle, frondIndex) => {
    const steps = Math.ceil(height / FINE_PIXEL);
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      // The frond bends down toward its tip.
      const fx = toFinePixel(x + Math.cos(angle) * height * share);
      const fy = toFinePixel(groundY + Math.sin(angle) * height * share + height * 0.5 * share * share);
      ctx.fillStyle = frondIndex % 2 === 0 ? colors.fern : colors.fernLight;
      ctx.fillRect(fx, fy, FINE_PIXEL, FINE_PIXEL);
      if (step % 2 === 0 && share < 0.9) {
        const leaflet = toFinePixel((1 - share) * 2) + FINE_PIXEL;
        ctx.fillRect(fx, fy - leaflet, FINE_PIXEL, leaflet);
        ctx.fillRect(fx, fy, FINE_PIXEL, leaflet);
      }
    }
  });
}

function makeFernModel(name, x, groundY, meters) {
  const height = metersToSteps(meters, groundY);
  const box = { left: x - height, top: groundY - height, width: 2 * height, height: height };
  return makeModel(name, box, (colors) => drawFern(colors, x, groundY, meters));
}

// A heliconia: a few stems with red bracts in a zigzag, each with a yellow tip, like small lobster claws.
function drawHeliconia(colors, x, groundY) {
  const stemHeights = [7, 9, 6];
  stemHeights.forEach((stemHeight, index) => {
    const stemX = x + index * 2;
    ctx.fillStyle = colors.fern;
    ctx.fillRect(stemX, groundY - stemHeight, FINE_PIXEL, stemHeight);
    for (let bract = 0; bract < 3; bract++) {
      const side = bract % 2 === 0 ? -FINE_PIXEL * 2 : FINE_PIXEL;
      const bractY = groundY - stemHeight + bract * 1.5;
      ctx.fillStyle = colors.heliconia;
      ctx.fillRect(stemX + side, bractY, FINE_PIXEL * 2, FINE_PIXEL * 2);
      ctx.fillStyle = colors.heliconiaTip;
      ctx.fillRect(stemX + side, bractY, FINE_PIXEL, FINE_PIXEL);
    }
  });
}

function makeHeliconiaModel(name, x, groundY) {
  const box = { left: x - 2, top: groundY - 10, width: 8, height: 10 };
  return makeModel(name, box, (colors) => drawHeliconia(colors, x, groundY));
}

// The water and the jungle floor, without the details, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the floor.
export function drawRainforestBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, FLOOR_TOP_Y + 6, fromX, toX);
  drawFloor(colors, fromX, toX, getGroundTopY);
  drawGrassBlades(getPointsInStrip(grassBlades, fromX, toX, getGroundTopY), colors.grassTuft);
  drawWalkPath(colors, false, fromX, toX);
}

// The hills with their mist, the far forest and the skyline, for the strip between two scenes (see
// joins.js). getHeightShare makes the hills sink into the sea, in the join next to the beach.
export function drawRainforestFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawMist(colors, fromX, toX, getHeightShare);
  drawRainforestForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the rainforest bay that does not move.
function drawRainforestLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawMist(colors);
  drawModels(RAINFOREST_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(colors.farBush[0]);
  drawFloor(colors);
  drawGrassBlades(grassBlades, colors.grassTuft);
  drawWalkPath(colors, false);
}

export function drawRainforest(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawLake(colors.lake, colors.lakeShine, bayShines, time, sky, FLOOR_TOP_Y + 6);
  drawCached("rainforest", colors, () => drawRainforestLand(colors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("rainforest-trees", colors, () => drawModels(RAINFOREST_MODELS, colors, "front"));
  drawModelsEachFrame(RAINFOREST_MODELS, colors, time, sky, "front");
  drawButterflies(RAINFOREST_BUTTERFLIES, time, sky);
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
  drawPickedModel(RAINFOREST_MODELS, colors, time, sky);
}
