// The trees in a join: a tree of the left season on the left, and one of the right season on the right
// (see joins.js). Each scene has its own tree, or a part in place of a tree.

import { WORLD_HEIGHT, ctx } from "../drawing/canvas.js";
import { deriveColors } from "../drawing/colors.js";
import { pseudoRandom, withSeededRandom } from "../drawing/math.js";
import { drawCircle } from "../drawing/shapes.js";
import {
  OLIVE_CROWN,
  drawStillStrokeTree,
  getStrokeTreeColors,
  makeStrokeTree,
} from "../drawing/trees.js";
import { drawSwayingPine } from "../drawing/pines.js";
import { drawBareTree, makeBareTree } from "../drawing/bare-trees.js";
import { drawGrassTuft } from "../drawing/grass.js";
import { makePalmModel } from "../drawing/palms.js";
import { drawCrateStack } from "../seasons/harbour.js";
import { drawBananaPlant } from "../seasons/rainforest.js";
import { getWinterPineColors } from "../seasons/winter/winter.js";
import { JOIN_WIDTH, SEASON_ORDER } from "./layout.js";

// Where the trees in a join stand, in grid steps from the join's left edge.
// The big trees at the edge of each season reach about 35 steps into the join, so these two stand
// between them. They are small enough that no tree covers another one.
const JOIN_TREE_SPOTS = [
  { x: 57, baseY: 170, height: 46 },
  { x: 104, baseY: 168, height: 42 },
];

// Stroke trees are planned once, because their leaf strokes are random. The key is the spot and the season.
const joinTrees = new Map();

// Returns the season of the tree at a spot: the season whose ground the spot is closer to.
function getJoinTreeSeason(spot, leftSeason, rightSeason) {
  if (spot.x < JOIN_WIDTH / 2) {
    return leftSeason;
  }
  return rightSeason;
}

// The tree of a season at a spot: a leafy tree, or a bare tree with makeTree = makeBareTree. It is made
// the first time it is drawn, inside withSeededRandom, so it has the same leaves or branches every time,
// and the other random parts of the scene keep their look. The seed is different for each spot and season.
function getJoinStrokeTree(spot, season, makeTree = makeStrokeTree) {
  const key = spot.x + "-" + season;
  if (!joinTrees.has(key)) {
    // A scene that is not in SEASON_ORDER, like the bay, gets the number after the 4 seasons.
    let sceneNumber = SEASON_ORDER.indexOf(season);
    if (sceneNumber === -1) {
      sceneNumber = SEASON_ORDER.length;
    }
    const seed = 5000 + spot.x * 10 + sceneNumber;
    joinTrees.set(
      key,
      withSeededRandom(seed, () => makeTree(spot.x, spot.baseY, spot.height)),
    );
  }
  return joinTrees.get(key);
}

// A tree of a leafy kind at a spot, in the leaf colors named leafName. The tree is cached, so its
// colors keep the day colors (see deriveColors in colors.js). makeTree plans its shape (see
// getJoinStrokeTree).
function drawJoinStrokeTree(spot, season, colors, joinName, leafName, makeTree = makeStrokeTree) {
  const treeName = joinName + "-tree-" + spot.x;
  const treeColors = deriveColors(colors, (setColors) =>
    getStrokeTreeColors(setColors, setColors[leafName]),
  );
  drawStillStrokeTree(treeName, getJoinStrokeTree(spot, season, makeTree), treeColors);
}

// An olive tree of the dry hills: lower than the other join trees, with the wide olive crown.
function makeJoinOliveTree(x, baseY, height) {
  return makeStrokeTree(x, baseY, height * 0.8, OLIVE_CROWN);
}

function drawJoinOliveTree(spot, season, colors, joinName) {
  drawJoinStrokeTree(spot, season, colors, joinName, "oliveLeaf", makeJoinOliveTree);
}

// An autumn birch, in one of the autumn leaf colors.
function drawAutumnJoinTree(spot, season, colors, joinName) {
  const leafNames = ["orangeLeaves", "yellowLeaves", "redLeaves"];
  const leafName = leafNames[Math.floor(pseudoRandom(spot.x, 41) * leafNames.length)];
  drawJoinStrokeTree(spot, season, colors, joinName, leafName);
}

// A cherry tree in bloom.
function drawBlossomJoinTree(spot, season, colors, joinName) {
  drawJoinStrokeTree(spot, season, colors, joinName, "blossomTree");
}

// A leafy tree of the bay or the summer lake.
function drawLeafyJoinTree(spot, season, colors, joinName) {
  drawJoinStrokeTree(spot, season, colors, joinName, "leafyTree");
}

// A bare tree of the mild winter.
function drawBareJoinTree(spot, season, colors) {
  drawBareTree(getJoinStrokeTree(spot, season, makeBareTree), colors);
}

// The harbour has a stack of crates in place of a tree.
function drawJoinCrates(spot, season, colors) {
  drawCrateStack(colors, spot.x - 6, Math.min(spot.baseY, WORLD_HEIGHT - 2));
}

// The rainforest has a banana plant.
function drawJoinBananaPlant(spot, season, colors) {
  drawBananaPlant(colors, spot.x, Math.min(spot.baseY, WORLD_HEIGHT - 2), spot.height * 0.8);
}

// A young date palm of the desert. It sways like the palms of the desert (see palms.js), so it is drawn
// in every frame.
function drawJoinDatePalm(spot, season, colors, joinName, time) {
  const palm = {
    baseX: spot.x,
    baseY: Math.min(spot.baseY, WORLD_HEIGHT - 2),
    trunkHeight: Math.round(spot.height * 0.75),
    trunkBend: 2,
    size: 0.45,
    isDatePalm: true,
  };
  makePalmModel(joinName + "-palm-" + spot.x, palm).drawEachFrame(colors, time);
}

// A snowy pine of the winter.
function drawJoinPine(spot, season, colors, joinName, time) {
  const pine = { x: spot.x, baseY: spot.baseY, height: spot.height };
  // pseudoRandom picks the pine's green, the same in every frame.
  const green = Math.floor(pseudoRandom(spot.x, 43) * colors.pine.length);
  const pineColors = deriveColors(colors, (setColors) => getWinterPineColors(setColors, green));
  drawSwayingPine(joinName + "-pine-" + spot.x, pine, pineColors, time);
}

// The beach has beach grass by a rock.
function drawJoinBeachGrass(spot, season, colors) {
  const groundY = Math.min(spot.baseY, WORLD_HEIGHT - 2);
  ctx.fillStyle = colors.rockShade;
  drawCircle(spot.x + 4, groundY - 2, 3);
  ctx.fillStyle = colors.rock;
  drawCircle(spot.x + 3, groundY - 3, 2);
  drawGrassTuft(spot.x - 2, groundY, 12, [
    colors.palmLeafShade,
    colors.palmLeaf,
    colors.palmLeafLight,
  ]);
}

// The tree of each scene, a key of SCENES (see scenes.js).
const JOIN_TREE_DRAWERS = {
  spring: drawBlossomJoinTree,
  summer: drawJoinBeachGrass,
  autumn: drawAutumnJoinTree,
  winter: drawJoinPine,
  mildWinter: drawBareJoinTree,
  summerLake: drawLeafyJoinTree,
  bay: drawLeafyJoinTree,
  harbour: drawJoinCrates,
  rainforest: drawJoinBananaPlant,
  desert: drawJoinDatePalm,
  desertSpring: drawJoinDatePalm,
  desertAutumn: drawJoinDatePalm,
  desertWinter: drawJoinDatePalm,
  dryHills: drawJoinOliveTree,
};

// Draws the two trees of the join between leftSeason and rightSeason, each in its own season's colors.
export function drawJoinTrees(leftSeason, rightSeason, leftColors, rightColors, joinName, time) {
  JOIN_TREE_SPOTS.forEach((spot) => {
    const season = getJoinTreeSeason(spot, leftSeason, rightSeason);
    let treeColors = leftColors;
    if (season === rightSeason) {
      treeColors = rightColors;
    }
    JOIN_TREE_DRAWERS[season](spot, season, treeColors, joinName, time);
  });
}
