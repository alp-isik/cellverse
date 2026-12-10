// Summer: a beach with the trees of the place (palms, a stone pine, leafy trees or a birch), and an
// island with a lighthouse far out at sea (lighthouse-island.js). The towels are in beach-towels.js, the
// palms in drawing/palms.js.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  ctx,
  drawCached,
  toFinePixel,
  worldOffsetX,
} from "../../drawing/canvas.js";
import { easeInOut, getPointsInStrip, makeRandomPoints } from "../../drawing/math.js";
import { drawBands } from "../../drawing/shapes.js";
import { drawModels, drawModelsEachFrame, drawPickedModel } from "../../drawing/models.js";
import { UMBRELLA_CROWN, makeLeafyTreeModel, makeStrokeTreeModel } from "../../drawing/trees.js";
import { drawReflection } from "../../drawing/water.js";
import { drawBoatOnPiece } from "../../world/boat.js";
import { drawRainRings } from "../../weather/rain.js";
import { drawCloudShadows } from "../../weather/cloud-shadows.js";
import { drawGulls } from "../../life/birds.js";
import { SUMMER_FIREFLY_COUNT, drawFireflies } from "../../life/insects.js";
import { drawWalkPath } from "../../drawing/walk-path.js";
import {
  COCONUT_ON_SAND,
  CRACKED_COCONUT,
  makePalmModel,
  makeSandCoconutModel,
} from "../../drawing/palms.js";
import { makeBeachTowelModel } from "./beach-towels.js";
import { makeIslandModel, makeLighthouseModel } from "./lighthouse-island.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const SUMMER_COLORS = {
  sea: ["#3f8fd0", "#2f7cc0", "#2569ad", "#1d5898"],
  wave: "#7cc0ec",
  foam: "#ffffff",
  wetSand: "#c9a27a",
  sand: "#f2d39b",
  sandDot: "#d9b680",
  // The boardwalk where the people walk (see walk-path.js): the boards, the gaps and edges, and knots.
  walkPath: "#b48a5e",
  walkPathEdge: "#7e5a3a",
  walkPathMark: "#9a7450",
  palmTrunkLight: "#c49a64",
  palmTrunk: "#a0784a",
  palmRing: "#6b4f31",
  palmLeafHighlight: "#d6ec7a",
  palmLeafLight: "#a6d84a",
  palmLeaf: "#5fae3a",
  palmLeafShade: "#2e7a2e",
  palmLeafBack: "#245e2a",
  // Coconuts, in the style of a pixel-art coconut: a dark outline, a brown shell with a light side,
  // and white flesh with a grey middle in a cracked one.
  coconutOutline: "#3a2a22",
  coconutLight: "#c8783a",
  coconut: "#8a5a2a",
  coconutDark: "#5e3c1e",
  coconutFlesh: "#f4f1ea",
  coconutCore: "#9a9a9a",
  coconutCoreLight: "#c4c4c4",
  // The island is far away, so its greens are a bit blue and pale. 3 shades, dark first.
  island: ["#2f6b4c", "#4d9156", "#80bd6c"],
  // The hill at the back is even further away, so it is paler still. Body, then the lit top edge.
  islandFar: ["#7aa596", "#9cc2a8"],
  islandSand: "#e9d9ae",
  islandReflection: "#2f74b4",
  rock: "#8a8f96",
  rockShade: "#5f646b",
  lighthouse: "#f4f1ea",
  lighthouseShade: "#c9c4bb",
  lighthouseTop: "#c8423a",
  // The keeper's dock by the lighthouse, where the sailboat moors.
  dock: "#8a6242",
  dockShade: "#5c3f2a",
  // The 2 beach towels: one with stripes of blue, white and yellow, one of teal, white and coral.
  // Both have a white fringe at the ends.
  towelBlue: "#2f6fc4",
  towelWhite: "#f4f1e8",
  towelYellow: "#f2c23a",
  towelTeal: "#2a9a8a",
  towelCoral: "#f08a6a",
  // The beach umbrella: red and white stripes, a darker rim and a light pole.
  beachUmbrella: "#d8483a",
  beachUmbrellaLight: "#f4f1e8",
  beachUmbrellaRim: "#a8332a",
  beachUmbrellaPole: "#d8d4cc",
};

// The trees on the beach of the shown place: "palms", "stonePines", "leafyTrees" or "birch" (see
// getBeachTreesWith in climate.js). main.js sets it in each frame with setBeachTrees.
let beachTrees = "palms";

export function setBeachTrees(kind) {
  beachTrees = kind;
}

// True when the beach of the shown place has these trees.
function hasBeachTrees(kind) {
  if (beachTrees === kind) {
    return true;
  }
  return false;
}

// The colors of the trees on the beach, for each kind of trees. The palm colors are in SUMMER_COLORS,
// because the bay and the joins use them too.
const BEACH_TREE_COLORS = {
  palms: {},
  // The brown trunks and the leaves of the leafy trees of the bay and the summer lake.
  leafyTrees: {
    trunkLight: "#a88466",
    trunk: "#76543c",
    trunkShade: "#4c3424",
    bark: "#3a2618",
    leafyTree: ["#1f5424", "#367e30", "#5fae3a", "#a6d84a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
  // A stone pine: red-brown bark in plates, and dark grey-green needles.
  stonePines: {
    trunkLight: "#b07a56",
    trunk: "#80503a",
    trunkShade: "#523226",
    bark: "#2e1c14",
    stonePineNeedles: ["#1c3a26", "#2c5632", "#47753c", "#7ea45a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
  // A birch: the white bark of the autumn birches, with small light green summer leaves.
  birch: {
    trunkLight: "#ffffff",
    trunk: "#e8e4dc",
    trunkShade: "#9a948c",
    bark: "#2e2a28",
    birchLeaves: ["#2c5e26", "#4a8a32", "#7cbc46", "#c2e27a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
};

// The last summer colors for each kind of trees, so the colors are not copied in every frame.
const summerColorsByTrees = {};

// The summer colors for the shown place: SUMMER_COLORS with the colors of its beach trees.
export function getSummerColors() {
  if (summerColorsByTrees[beachTrees] === undefined) {
    summerColorsByTrees[beachTrees] = { ...SUMMER_COLORS, ...BEACH_TREE_COLORS[beachTrees] };
  }
  return summerColorsByTrees[beachTrees];
}

// Near the left and right edges of the scene, the tide and the ripples fade out over this width,
// in grid steps. Then the water line meets the joins at a fixed height.
const TIDE_EDGE_WIDTH = 60;

const waveDashes = makeRandomPoints(30, HORIZON_Y + 4, SHORE_Y - 4, 301);
const sandDots = makeRandomPoints(50, SHORE_Y + 10, HEIGHT, 302);

function drawSea(colors, time, sky) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT);

  ctx.fillStyle = colors.wave;
  waveDashes.forEach((dash, i) => {
    const drift = Math.round(Math.sin(time * 0.8 + i) * 3);
    ctx.fillRect(dash.x + drift, dash.y, dash.length, 1);
  });

  drawReflection(sky, HORIZON_Y, SHORE_Y, time);
  drawRainRings(HORIZON_Y, SHORE_Y, time, sky);
}

// The water line moves in and out like the tide around SHORE_Y, with small ripples along it.
// Near the edges of the scene, and outside it, it stays still at SHORE_Y.
export function getWaterLineY(x, time) {
  const ripple = Math.sin(x * 0.06 + time) * 2;
  const tide = Math.sin(time * 0.6) * 4;
  const distanceFromEdge = Math.min(x, WIDTH - x);
  const motionShare = easeInOut(Math.min(1, Math.max(0, distanceFromEdge / TIDE_EDGE_WIDTH)));
  return toFinePixel(SHORE_Y + (ripple + tide) * motionShare);
}

// fromX and toX limit the shore to a part of the width.
// getLineY gives the water line at x. A join passes its own, so the edges of two seasons meet.
// The dry sand then moves with it, and keeps the same distance from the water line.
function drawShore(colors, time, fromX = 0, toX = WIDTH, getLineY = (x) => getWaterLineY(x, time)) {
  // The tops of the wet sand, the dry sand and the foam in each column, one fine pixel wide.
  const waterLineYs = [];
  const drySandYs = [];
  const foamYs = [];
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const ownWaterLineY = getWaterLineY(x, time);
    const waterLineY = getLineY(x);
    waterLineYs.push(waterLineY);
    drySandYs.push(SHORE_Y + 7 + Math.round(Math.sin(x * 0.1)) + (waterLineY - ownWaterLineY));
    foamYs.push(waterLineY - 1);
  }

  // The columns do not overlap, so each column still gets the wet sand, then the dry sand, then the foam.
  ctx.fillStyle = colors.wetSand;
  fillColumns(fromX, waterLineYs, (topY) => HEIGHT - topY);
  ctx.fillStyle = colors.sand;
  fillColumns(fromX, drySandYs, (topY) => HEIGHT - topY);
  ctx.fillStyle = colors.foam;
  fillColumns(fromX, foamYs, () => 3 * FINE_PIXEL);
}

// Fills columns one fine pixel wide from fromX: column i from topYs[i] down by getHeight(topYs[i]).
// Columns next to each other with the same top are one fillRect. That gives the same pixels with far
// fewer calls, because the shore is drawn in every frame.
function fillColumns(fromX, topYs, getHeight) {
  let runStart = 0;
  for (let i = 1; i <= topYs.length; i++) {
    if (i === topYs.length || topYs[i] !== topYs[runStart]) {
      const topY = topYs[runStart];
      ctx.fillRect(
        fromX + runStart * FINE_PIXEL,
        topY,
        (i - runStart) * FINE_PIXEL,
        getHeight(topY),
      );
      runStart = i;
    }
  }
}

// The dark dots in the sand. A join gives its own points (see drawSummerBase).
function drawSandDots(colors, dots = sandDots) {
  ctx.fillStyle = colors.sandDot;
  dots.forEach((dot) => {
    ctx.fillRect(dot.x, dot.y, 1, 1);
  });
}

// The sea and the beach, without the details, for the strip between two seasons (see joins.js).
// getGroundTopY gives the water line.
export function drawSummerBase(colors, time, fromX, toX, getGroundTopY) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT, fromX, toX);
  drawShore(colors, time, fromX, toX, getGroundTopY);
  // The sand dots go on into the join, and fade out with this side of it.
  drawSandDots(colors, getPointsInStrip(sandDots, fromX, toX, getGroundTopY));
  drawWalkPath(colors, true, fromX, toX);
}

// The palms: where the trunk stands, how tall it is, how far its top leans to the right
// (minus is to the left), and its size compared to the big palm (the crown and the trunk's width).
const BIG_PALM = { baseX: 32, baseY: 172, trunkHeight: 78, trunkBend: 16, size: 1 };
// The small palm stands at the left edge, in front, where Alp moved it in the edit mode (2026-11-21).
const SMALL_PALM = { baseX: 13, baseY: 172, trunkHeight: 45, trunkBend: -8, size: 0.54 };

// Marks a model to show only on a beach with these trees (see beachTrees).
function onlyWithBeachTrees(kind, model) {
  model.fitsPlace = () => hasBeachTrees(kind);
  return model;
}

// The parts of the summer scene, in the order they are drawn (see models.js). The trees on the beach
// follow the place (see beachTrees): only the ones of the shown place are drawn.
export const SUMMER_MODELS = [
  makeIslandModel(),
  makeLighthouseModel(),
  onlyWithBeachTrees("palms", makePalmModel("palm", BIG_PALM)),
  onlyWithBeachTrees("palms", makePalmModel("small palm", SMALL_PALM)),
  // At the foot of the big palm, where they fell.
  onlyWithBeachTrees("palms", makeSandCoconutModel("coconut", COCONUT_ON_SAND, 17, 167)),
  onlyWithBeachTrees("palms", makeSandCoconutModel("cracked coconut", CRACKED_COCONUT, 26.5, 169)),
  // Where the palms stand in a warm place. A seeded random plans their leaves.
  onlyWithBeachTrees("leafyTrees", makeLeafyTreeModel("leafy tree", 30, 172, 79)),
  onlyWithBeachTrees("leafyTrees", makeLeafyTreeModel("small leafy tree", 8, 174, 45)),
  // The stone pine of a coast with a hot, dry summer, like Istanbul: a flat crown high on a bare trunk.
  onlyWithBeachTrees(
    "stonePines",
    makeStrokeTreeModel(
      "stone pine",
      34,
      172,
      79,
      (colors) => colors.stonePineNeedles,
      null,
      UMBRELLA_CROWN,
    ),
  ),
  // The birch of a cold place. Its white trunk shows against the sand.
  onlyWithBeachTrees(
    "birch",
    makeStrokeTreeModel("birch", 58, 172, 70, (colors) => colors.birchLeaves),
  ),
  makeBeachTowelModel(),
];

export function drawSummer(colors, time, sky) {
  drawSea(colors, time, sky);
  // The island does not move, so it is drawn once and copied after that.
  const islandColors = {
    island: colors.island,
    islandFar: colors.islandFar,
    islandSand: colors.islandSand,
    islandReflection: colors.islandReflection,
    rock: colors.rock,
    rockShade: colors.rockShade,
    lighthouse: colors.lighthouse,
    lighthouseShade: colors.lighthouseShade,
    lighthouseTop: colors.lighthouseTop,
    dock: colors.dock,
    dockShade: colors.dockShade,
    // For a far part from another season (see getSeasonColorsLike in scenes.js).
    skyTint: colors.skyTint,
    skyTintAmount: colors.skyTintAmount,
    nightShare: colors.nightShare,
    isStrongWind: colors.isStrongWind,
  };
  // The cache is named after the season, so the edit mode can draw it again (see edit.js).
  drawCached("summer", islandColors, () => drawModels(SUMMER_MODELS, islandColors, "far"));
  drawModelsEachFrame(SUMMER_MODELS, colors, time, sky, "far");
  drawBoatOnPiece(worldOffsetX, time, sky);
  drawGulls(time, sky);
  drawShore(colors, time);
  drawSandDots(colors);
  // The boardwalk does not move, so it is drawn once and copied after that.
  const pathColors = {
    walkPath: colors.walkPath,
    walkPathEdge: colors.walkPathEdge,
    walkPathMark: colors.walkPathMark,
  };
  drawCached("summer-path", pathColors, () => drawWalkPath(pathColors, true));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  // starBrightness is 0 by day and 1 at night. The trees in front cover some of the fireflies.
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
  // The leafy trees and the birch stand still in a calm wind, so they are drawn once and copied after that.
  drawCached("summer-trees", colors, () => drawModels(SUMMER_MODELS, colors, "front"));
  drawModelsEachFrame(SUMMER_MODELS, colors, time, sky, "front");
  drawPickedModel(SUMMER_MODELS, colors, time, sky);
}
