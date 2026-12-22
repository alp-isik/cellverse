// The trees in a join: a tree of the left scene on the left, and one of the right scene on the right
// (see joins.js). Each scene has its own tree, or a part in place of a tree.

import { WORLD_HEIGHT, ctx } from "./drawing/canvas.js";
import { deriveColors } from "./drawing/colors.js";
import { pseudoRandom, withSeededRandom } from "../core/math.js";
import { drawCircle } from "./drawing/shapes.js";
import {
  OLIVE_CROWN,
  drawStillStrokeTree,
  getStrokeTreeColors,
  makeStrokeTree,
} from "./plants/trees.js";
import { drawSwayingPine } from "./plants/pines.js";
import { drawBareTree, makeBareTree } from "./plants/bare-trees.js";
import { drawGrassTuft } from "./plants/grass.js";
import { makePalmModel } from "./plants/palms.js";
import { drawCrateStack } from "./scenes/harbour.js";
import { drawBananaPlant } from "./scenes/rainforest.js";
import { getWinterPineColors } from "./scenes/winter/snowy-pines.js";
import { JOIN_WIDTH, SEASON_ORDER } from "./layout.js";

// Where the trees in a join stand, in grid steps from the join's left edge.
// The big trees at the edge of each scene reach about 35 steps into the join, so these two stand
// between them. They are small enough that no tree covers another one.
const JOIN_TREE_SPOTS = [
  { x: 57, baseY: 170, height: 46 },
  { x: 104, baseY: 168, height: 42 },
];

// Stroke trees are planned once, because their leaf strokes are random. The key is the spot and the scene.
const joinTrees = new Map();

// Returns the scene of the tree at a spot: the scene whose ground the spot is closer to.
function getJoinTreeScene(spot, leftSceneName, rightSceneName) {
  if (spot.x < JOIN_WIDTH / 2) {
    return leftSceneName;
  }
  return rightSceneName;
}

// The tree of a scene at a spot: a leafy tree, or a bare tree with makeTree = makeBareTree. It is made
// the first time it is drawn, inside withSeededRandom, so it has the same leaves or branches every time,
// and the other random parts of the scene keep their look. The seed is different for each spot and scene.
function getJoinStrokeTree(spot, sceneName, makeTree = makeStrokeTree) {
  const key = spot.x + "-" + sceneName;
  if (!joinTrees.has(key)) {
    // A scene that is not in SEASON_ORDER, like the bay, gets the number after the 4 seasons.
    let sceneNumber = SEASON_ORDER.indexOf(sceneName);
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
function drawJoinStrokeTree(
  spot,
  sceneName,
  colors,
  joinName,
  leafName,
  makeTree = makeStrokeTree,
) {
  const treeName = joinName + "-tree-" + spot.x;
  const treeColors = deriveColors(colors, (setColors) =>
    getStrokeTreeColors(setColors, setColors[leafName]),
  );
  drawStillStrokeTree(treeName, getJoinStrokeTree(spot, sceneName, makeTree), treeColors);
}

// An olive tree of the dry hills: lower than the other join trees, with the wide olive crown.
function makeJoinOliveTree(x, baseY, height) {
  return makeStrokeTree(x, baseY, height * 0.8, OLIVE_CROWN);
}

function drawJoinOliveTree(spot, sceneName, colors, joinName) {
  drawJoinStrokeTree(spot, sceneName, colors, joinName, "oliveLeaf", makeJoinOliveTree);
}

// An autumn birch, in one of the autumn leaf colors.
function drawAutumnJoinTree(spot, sceneName, colors, joinName) {
  const leafNames = ["orangeLeaves", "yellowLeaves", "redLeaves"];
  const leafName = leafNames[Math.floor(pseudoRandom(spot.x, 41) * leafNames.length)];
  drawJoinStrokeTree(spot, sceneName, colors, joinName, leafName);
}

// A cherry tree in bloom.
function drawBlossomJoinTree(spot, sceneName, colors, joinName) {
  drawJoinStrokeTree(spot, sceneName, colors, joinName, "blossomTree");
}

// A leafy tree of the bay or the summer lake.
function drawLeafyJoinTree(spot, sceneName, colors, joinName) {
  drawJoinStrokeTree(spot, sceneName, colors, joinName, "leafyTree");
}

// A bare tree of the mild winter.
function drawBareJoinTree(spot, sceneName, colors) {
  drawBareTree(getJoinStrokeTree(spot, sceneName, makeBareTree), colors);
}

// The harbour has a stack of crates in place of a tree.
function drawJoinCrates(spot, sceneName, colors) {
  drawCrateStack(colors, spot.x - 6, Math.min(spot.baseY, WORLD_HEIGHT - 2));
}

// The rainforest has a banana plant.
function drawJoinBananaPlant(spot, sceneName, colors) {
  drawBananaPlant(colors, spot.x, Math.min(spot.baseY, WORLD_HEIGHT - 2), spot.height * 0.8);
}

// A young date palm of the desert. It sways like the palms of the desert (see palms.js), so it is drawn
// in every frame.
function drawJoinDatePalm(spot, sceneName, colors, joinName, time) {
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
function drawJoinPine(spot, sceneName, colors, joinName, time) {
  const pine = { x: spot.x, baseY: spot.baseY, height: spot.height };
  // pseudoRandom picks the pine's green, the same in every frame.
  const green = Math.floor(pseudoRandom(spot.x, 43) * colors.pine.length);
  const pineColors = deriveColors(colors, (setColors) => getWinterPineColors(setColors, green));
  drawSwayingPine(joinName + "-pine-" + spot.x, pine, pineColors, time);
}

// The beach has beach grass by a rock.
function drawJoinBeachGrass(spot, sceneName, colors) {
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

// The tree of each scene, a key of SCENES (see scene-table.js).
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

// Draws the two trees of the join between leftSceneName and rightSceneName, each in its own scene's colors.
export function drawJoinTrees(
  leftSceneName,
  rightSceneName,
  leftColors,
  rightColors,
  joinName,
  time,
) {
  JOIN_TREE_SPOTS.forEach((spot) => {
    const sceneName = getJoinTreeScene(spot, leftSceneName, rightSceneName);
    let treeColors = leftColors;
    if (sceneName === rightSceneName) {
      treeColors = rightColors;
    }
    JOIN_TREE_DRAWERS[sceneName](spot, sceneName, treeColors, joinName, time);
  });
}
