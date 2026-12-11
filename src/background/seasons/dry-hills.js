// The dry summer hills: summer at a place with hot, dry summers, like Rome, Athens or Los Angeles
// (Köppen Cs, see getPlaceSceneRing in season.js). Gold grass dried by the sun, olive trees with
// grey-green leaves, dark cypresses, a dry-stone wall, brown hills in the haze, and the fields of the
// south: stubble, vineyards and olive groves. By day a warm haze lies over the horizon (see haze.js).
// The water of the place shows as in the other lake scenes (see water.js).

import {
  FINE_PIXEL,
  HORIZON_Y,
  PIXELS_PER_STEP,
  SHORE_Y,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  drawCached,
  toFinePixel,
} from "../drawing/canvas.js";
import { getPointsInStrip, makeRandomPoints, pseudoRandom } from "../drawing/math.js";
import { drawModels, drawModelsEachFrame, makeModel } from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  MOUNTAIN_HELPER_COLORS,
  NEAR_MOUNTAINS,
  drawMountains,
} from "../drawing/mountains.js";
import {
  OLIVE_CROWN,
  drawShoreForest,
  drawShoreLine,
  makeShoreForestModels,
  makeStrokeTreeModel,
} from "../drawing/trees.js";
import { drawMeadowDetails, drawMeadowGround, makeGrassTuftModel } from "../drawing/grass.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { SUMMER_FIREFLY_COUNT, drawButterflies, drawFireflies } from "../life/insects.js";
import { metersToSteps } from "../drawing/sizes.js";
import { ROAD_COLORS } from "../drawing/far-fields.js";
import { drawHaze } from "../drawing/haze.js";
import {
  SEA_SHORE_COLORS,
  drawFieldsOfPlace,
  drawPlaceWater,
  drawSeaShore,
  drawWaterDownToBottom,
  getFarShoreColor,
  getPlaceWaterColors,
} from "../drawing/water.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const DRY_HILLS_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // The fields of the south in summer (see far-fields.js): stubble after the harvest, vineyards in
  // rows, pale dry hay, olive groves, ploughed ochre earth and cut hay. Rows of cypresses stand
  // between them in place of hedges.
  farFields: ["#d8b864", "#7a8a44", "#cdb070", "#8a9460", "#b88a4c", "#c8a458"],
  farFieldStripes: ["#bc9c4c", "#5a6a30", "#b49a5c", "#6e7a4a", "#9c7240", "#b0904a"],
  hedge: "#2c3e26",
  hedgeLight: "#4e6238",
  farFieldHaze: "#c8bca8",
  ...ROAD_COLORS,
  strawBale: ["#a88a3a", "#d8b85a", "#f0dc8a"],
  // Pale hills far away in the haze, and the dry, brown-green hills nearer.
  farMountain: "#b8aea4",
  mountain: "#9a8e66",
  // The warm haze of a hot day over the horizon (see haze.js), thinner than in the desert.
  haze: "#f0e4cc",
  hazeStrength: 0.3,
  lake: ["#3f8ac4", "#357cb8", "#2c6eaa"],
  lakeShine: "#a4ccec",
  sea: ["#3a8cc0", "#2f7eb4", "#2670a6"],
  seaShine: "#a8d4f0",
  ...SEA_SHORE_COLORS,
  // Grass dried gold by the sun, darker toward the front.
  meadowLight: "#ecd48a",
  meadow: ["#d2b060", "#c6a254", "#b8944a"],
  grass: "#8c7238",
  // The path where the people walk (see walk-path.js): dry, pale earth.
  walkPath: "#d0b48a",
  walkPathEdge: "#a48662",
  walkPathMark: "#e6d6b6",
  grassTuft: ["#8a7032", "#b8984a", "#e0c878"],
  // The last flowers of the dry summer: white wild carrot, red poppies, purple thistles and yellow
  // everlasting.
  flowers: ["#f4ecd0", "#d8503a", "#9a7ac0", "#f0c840"],
  // The far shore: dark scrub and holm oaks, and about one in four a grey-green olive grove.
  farBush: ["#3e4a2c", "#5a6440", "#7c845a"],
  farBushLight: ["#56603e", "#7a845a", "#a4a87c"],
  // The grey, twisted trunk of an olive tree, and its grey-green leaves.
  trunkLight: "#a49882",
  trunk: "#766c5a",
  trunkShade: "#4e463a",
  bark: "#3a3228",
  oliveLeaf: ["#4a5838", "#6c7a52", "#929e74", "#bcc49c"],
  // The near-black green of a cypress, lit on the left.
  cypress: ["#1e3424", "#2c4a2e", "#46663c"],
  // The dry-stone wall: pale limestone, lit from the top left, with dark gaps between the stones.
  wallStone: ["#8c8270", "#b2a68e", "#d6ccb2"],
  wallGap: "#5c5446",
};

// The olive trees stand where the big trees of the other summer scenes stand, so none stands on the
// walk path or covers the people. An old olive tree is about 6 to 7 m tall (see sizes.js).
const OLIVE_TREES = [
  { name: "olive tree 1", x: 24, baseY: 172, meters: 7 },
  { name: "olive tree 2", x: 66, baseY: 166, meters: 6 },
  { name: "olive tree 3", x: 258, baseY: 168, meters: 6.5 },
  { name: "olive tree 4", x: 298, baseY: 172, meters: 7 },
  { name: "young olive tree", x: 104, baseY: 172, meters: 3.5 },
];

// The cypresses: a row behind the stone wall, and a tall one on the right. A cypress is about 10 to
// 12 m tall and 2 m wide.
const CYPRESSES = [
  { name: "cypress 1", x: 154, groundY: 148, meters: 10 },
  { name: "cypress 2", x: 163, groundY: 148.5, meters: 11.5 },
  { name: "cypress 3", x: 172, groundY: 148, meters: 9 },
  { name: "tall cypress", x: 236, groundY: 172, meters: 11 },
];
const CYPRESS_WIDTH_METERS = 2;

// The dry-stone wall across the middle of the hill, behind the people: from left to right at groundY,
// about 1 m high.
const STONE_WALL = { left: 92, right: 232, groundY: 150, meters: 1 };

// The small dark cypresses on the far shore: their x in the world of the scene.
const FAR_CYPRESS_XS = [38, 43, 128, 196, 201, 206, 276];

// The parts of the dry hills, in the order they are drawn (see models.js).
export const DRY_HILLS_MODELS = [
  ...makeShoreForestModels(getDryHillsForestColors, 4),
  makeModel(
    "far cypresses",
    { left: 30, top: HORIZON_Y - 7, width: 260, height: 7 },
    drawFarCypresses,
    "far",
  ),
  ...CYPRESSES.slice(0, 3).map((cypress) => makeCypressModel(cypress)),
  makeModel("stone wall", getStoneWallBox(), drawStoneWall),
  makeGrassTuftModel("tuft 1", 120, 155),
  makeGrassTuftModel("tuft 2", 138, 170),
  makeGrassTuftModel("tuft 3", 196, 166),
  makeGrassTuftModel("tuft 4", 214, 154),
  makeCypressModel(CYPRESSES[3]),
  ...OLIVE_TREES.map((tree) => makeOliveTreeModel(tree)),
];

const lakeShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 721);
const flowers = makeRandomPoints(50, SHORE_Y + 6, WORLD_HEIGHT - 1, 722);
const grassBlades = makeRandomPoints(460 * PIXELS_PER_STEP, SHORE_Y + 4, WORLD_HEIGHT, 723);
const CYPRESS_SEED = 724;
const WALL_SEED = 725;
// Butterflies of a dry meadow (see insects.js).
const DRY_HILLS_BUTTERFLIES = ["smallWhite", "commonBlue"];

// The top edge of the hill in front goes gently up and down, a bit other than the other scenes.
export function getDryHillsTopY(x) {
  return SHORE_Y + toFinePixel(Math.sin(x * 0.024 + 5) * 3);
}

function getDryHillsForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.farBushLight];
}

// The far forest for a join. The scene itself draws it as models.
function drawDryHillsForest(colors, fromX, toX) {
  drawShoreForest(
    getDryHillsForestColors(colors),
    getFarShoreColor(colors, colors.farBush[0]),
    fromX,
    toX,
  );
}

// The small dark cypresses that stand up out of the far shore, in pairs and threes.
function drawFarCypresses(colors) {
  FAR_CYPRESS_XS.forEach((x, i) => {
    const height = 4 + toFinePixel(pseudoRandom(i, CYPRESS_SEED) * 3);
    for (let rise = 0; rise < height; rise += FINE_PIXEL) {
      const share = rise / height;
      ctx.fillStyle = colors.cypress[0];
      if (share < 0.7) {
        ctx.fillRect(x - FINE_PIXEL, HORIZON_Y - rise - FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
      } else {
        ctx.fillRect(x, HORIZON_Y - rise - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
      }
    }
  });
}

// An olive tree: a stroke tree with the wide, loose olive crown and grey-green leaves.
function makeOliveTreeModel(tree) {
  const height = metersToSteps(tree.meters, tree.baseY);
  return makeStrokeTreeModel(
    tree.name,
    tree.x,
    tree.baseY,
    height,
    (colors) => colors.oliveLeaf,
    null,
    OLIVE_CROWN,
  );
}

// How wide a cypress is at a share of its height, from 0 at the foot to 1 at the tip, as a share of
// its widest: a bit narrower at the foot, widest at about a fifth of its height, then a long taper
// to a sharp tip.
function getCypressWidthShare(share) {
  const foot = Math.min(1, (share + 0.1) / 0.3);
  return foot * Math.pow(1 - share, 0.75);
}

function getCypressBox(cypress) {
  const height = metersToSteps(cypress.meters, cypress.groundY);
  const halfWidth = metersToSteps(CYPRESS_WIDTH_METERS / 2, cypress.groundY);
  return {
    left: cypress.x - halfWidth - 1,
    top: cypress.groundY - height - 1,
    width: 2 * halfWidth + 2,
    height: height + 2,
  };
}

// A cypress: a slim dark spire of dense leaves, drawn one fine row at a time from its foot up. The
// edge is ragged with the tufts of its sprays, the left side is lit, and a short trunk shows at the
// foot.
function makeCypressModel(cypress) {
  const height = toFinePixel(metersToSteps(cypress.meters, cypress.groundY));
  const halfWidth = metersToSteps(CYPRESS_WIDTH_METERS / 2, cypress.groundY);
  const { x, groundY } = cypress;
  return makeModel(cypress.name, getCypressBox(cypress), (colors) => {
    ctx.fillStyle = colors.trunkShade;
    ctx.fillRect(toFinePixel(x - FINE_PIXEL), groundY - 1, 2 * FINE_PIXEL, 1);
    for (let rise = 1; rise < height; rise += FINE_PIXEL) {
      const share = rise / height;
      const row = Math.round(rise / FINE_PIXEL);
      // The sprays make the outline swell and narrow a little, every 2 steps or so.
      const tuft = 1 + 0.15 * Math.sin(rise * 1.7 + x);
      const rowHalf = toFinePixel(halfWidth * getCypressWidthShare(share) * tuft) + FINE_PIXEL;
      const y = groundY - rise - FINE_PIXEL;
      for (let dx = -rowHalf; dx < rowHalf; dx += FINE_PIXEL) {
        const random = pseudoRandom(row * 61 + Math.round(dx / FINE_PIXEL), CYPRESS_SEED + x);
        const isEdge = dx < -rowHalf + FINE_PIXEL || dx >= rowHalf - FINE_PIXEL;
        if (isEdge && random < 0.4) {
          continue;
        }
        let color = colors.cypress[0];
        if (dx < -rowHalf * 0.3) {
          color = colors.cypress[1];
          if (random > 0.75) {
            color = colors.cypress[2];
          }
        } else if (dx < rowHalf * 0.2 && random > 0.85) {
          color = colors.cypress[1];
        }
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y, FINE_PIXEL, FINE_PIXEL);
      }
    }
  });
}

function getStoneWallBox() {
  const height = metersToSteps(STONE_WALL.meters, STONE_WALL.groundY);
  return {
    left: STONE_WALL.left,
    top: STONE_WALL.groundY - height - 1,
    width: STONE_WALL.right - STONE_WALL.left,
    height: height + 2,
  };
}

// The dry-stone wall: rows of flat limestones laid without mortar, each stone lit on its top and left
// edge and shaded on its right, with dark gaps between them, a row of rounded cap stones on top, and
// its shadow on the grass under it.
function drawStoneWall(colors) {
  const wall = STONE_WALL;
  const height = toFinePixel(metersToSteps(wall.meters, wall.groundY));
  const topY = wall.groundY - height;
  ctx.fillStyle = colors.wallGap;
  ctx.fillRect(wall.left, topY, wall.right - wall.left, height);
  ctx.fillStyle = colors.grass;
  ctx.fillRect(wall.left, wall.groundY, wall.right - wall.left, FINE_PIXEL);
  // The rows of stones, from the bottom up. Each row starts a bit shifted, so the gaps do not line up.
  const rowHeight = 1.5;
  let row = 0;
  for (let rowY = wall.groundY - rowHeight; rowY >= topY; rowY -= rowHeight) {
    let x = wall.left - toFinePixel(pseudoRandom(row, WALL_SEED) * 2);
    let stone = 0;
    while (x < wall.right) {
      const width = 2 + toFinePixel(pseudoRandom(row * 50 + stone, WALL_SEED + 1) * 2);
      const left = Math.max(wall.left, x);
      const right = Math.min(wall.right, x + width - FINE_PIXEL);
      drawWallStone(colors, left, rowY, right - left, rowHeight - FINE_PIXEL);
      x += width;
      stone++;
    }
    row++;
  }
  // The cap stones: smaller and rounder, set on edge along the top.
  let x = wall.left;
  let stone = 0;
  while (x < wall.right - 1) {
    const width = 1 + toFinePixel(pseudoRandom(stone, WALL_SEED + 2) * 1.5);
    const capHeight = 1 + toFinePixel(pseudoRandom(stone, WALL_SEED + 3));
    drawWallStone(colors, x, topY - capHeight + FINE_PIXEL, width, capHeight);
    x += width + FINE_PIXEL;
    stone++;
  }
}

// One stone of the wall: a light top edge and left edge, and a shaded right edge.
function drawWallStone(colors, left, top, width, height) {
  if (width <= 0) {
    return;
  }
  ctx.fillStyle = colors.wallStone[1];
  ctx.fillRect(left, top, width, height);
  ctx.fillStyle = colors.wallStone[2];
  ctx.fillRect(left, top, width, FINE_PIXEL);
  ctx.fillRect(left, top, FINE_PIXEL, height);
  ctx.fillStyle = colors.wallStone[0];
  ctx.fillRect(left + width - FINE_PIXEL, top + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
}

// The water and the dry grass, without the details, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the grass, and getWaterTopY where the water starts.
export function drawDryHillsBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getPlaceWaterColors(colors), SHORE_Y + 6, fromX, toX);
  drawMeadowGround(colors, fromX, toX, getGroundTopY);
  // The grass and the flowers go on into the join, and fade out with this side of it.
  const stripBlades = getPointsInStrip(grassBlades, fromX, toX, getGroundTopY);
  const stripFlowers = getPointsInStrip(flowers, fromX, toX, getGroundTopY);
  drawMeadowDetails(colors, stripBlades, stripFlowers);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  drawWalkPath(colors, false, fromX, toX);
}

// The hills, the far forest and the skyline, for the strip between two scenes (see joins.js).
// getHeightShare makes the hills sink into the sea, in the join next to the beach.
export function drawDryHillsFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawDryHillsForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the dry hills that does not move.
function drawDryHillsLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawFieldsOfPlace(colors, getDryHillsTopY);
  drawModels(DRY_HILLS_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(getFarShoreColor(colors, colors.farBush[0]));
  drawMeadowGround(colors, 0, WIDTH, getDryHillsTopY);
  drawMeadowDetails(colors, grassBlades, flowers);
  drawSeaShore(colors, 0, WIDTH, getDryHillsTopY);
  drawWalkPath(colors, false);
}

export function drawDryHills(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawPlaceWater(colors, lakeShines, time, sky, SHORE_Y + 6);
  drawCached("dryHills", colors, (dayColors) => drawDryHillsLand(dayColors));
  drawHaze(colors);
  // The cloud shadows lie on the ground, so the trees in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("dryHills-trees", colors, (dayColors) =>
    drawModels(DRY_HILLS_MODELS, dayColors, "front"),
  );
  // In a strong wind, the olive trees sway, so they are drawn in every frame (see trees.js).
  drawModelsEachFrame(DRY_HILLS_MODELS, colors, time, sky, "front");

  drawButterflies(DRY_HILLS_BUTTERFLIES, time, sky, flowers);
  // Fireflies on warm nights in early summer.
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
}
