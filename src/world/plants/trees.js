// Leafy trees: the shore forest, bushes, tree lines and the big stroke trees.

import {
  FINE_PIXEL,
  HORIZON_Y,
  PIXELS_PER_STEP,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  getCachedCanvas,
  toFinePixel,
} from "../drawing/canvas.js";
import { pseudoRandom, withSeededRandom } from "../../core/math.js";
import { drawCircle, pictureToCells } from "../drawing/shapes.js";
import { makeModel } from "../drawing/models.js";
import { drawGrassTuft } from "./grass.js";
import { getWindStrength } from "../weather/wind.js";

// The far forest's tree tops are 2 to SHORE_TREE_MAX_RADIUS steps big. drawTreeline puts them up to
// that far past fromX and toX, so a top can reach 2 * SHORE_TREE_MAX_RADIUS past them.
const SHORE_TREE_MAX_RADIUS = 4;
export const SHORE_OVERHANG = 2 * SHORE_TREE_MAX_RADIUS;
const SHORE_GROUND_Y = HORIZON_Y - 1;

// A forest on the far shore of a lake, along the horizon. Far trees are small. A slim shore of
// 2 rows under them fills the gaps between the round tops, like the beach of the island in summer,
// but in shoreColor. The rows reach SHORE_OVERHANG past fromX and toX, so no tree top hangs over
// the water where the forest ends. The bottom row is at HORIZON_Y - 1, like the island's sand.
export function drawShoreForest(colorSets, shoreColor, fromX = 0, toX = WIDTH) {
  drawTreeline(() => SHORE_GROUND_Y, 2, SHORE_TREE_MAX_RADIUS, colorSets, fromX, toX);
  drawShoreLine(shoreColor, fromX, toX);
}

// The slim shore under the far forest (see drawShoreForest).
export function drawShoreLine(shoreColor, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = shoreColor;
  ctx.fillRect(fromX - SHORE_OVERHANG, SHORE_GROUND_Y - 1, toX - fromX + 2 * SHORE_OVERHANG, 2);
}

// The far forest of a season's own scene as models, one for each tree top, on the far layer.
// The joins draw their own far forest with drawShoreForest. After the models, draw drawShoreLine.
// getColorSets(colors) gives the color sets from the season's colors. colorSetCount is how many.
export function makeShoreForestModels(getColorSets, colorSetCount) {
  const spots = getTreelineSpots(
    () => SHORE_GROUND_Y,
    2,
    SHORE_TREE_MAX_RADIUS,
    colorSetCount,
    0,
    WIDTH,
  );
  return spots.map((spot, i) => {
    const box = {
      left: spot.x - spot.radius,
      top: spot.groundY - 2 * spot.radius,
      width: 2 * spot.radius,
      height: 2 * spot.radius,
    };
    const drawTop = (colors) =>
      drawBush(spot.x, spot.groundY, spot.radius, getColorSets(colors)[spot.colorIndex]);
    return makeModel(`far tree ${i + 1}`, box, drawTop, "far");
  });
}

// A small round bush, like the trees but simpler: a dark ball, a lighter ball moved to the
// top left, and light dabs on top. bushColors are 3 shades, dark first.
// The dabs use pseudoRandom, so they stay in place between frames.
export function drawBush(centerX, groundY, radius, bushColors) {
  const centerY = groundY - radius;
  const shift = toFinePixel(radius * 0.3);

  ctx.fillStyle = bushColors[0];
  drawCircle(centerX, centerY, radius);
  ctx.fillStyle = bushColors[1];
  drawCircle(centerX - shift, centerY - shift, Math.max(1, Math.round(radius * 0.65)));

  ctx.fillStyle = bushColors[2];
  const dabCount = radius * 2 * PIXELS_PER_STEP;
  for (let i = 0; i < dabCount; i++) {
    const dx = (pseudoRandom(centerX + i, centerY) - 0.75) * radius;
    const dy = (pseudoRandom(centerX, centerY + i) - 0.75) * radius;
    ctx.fillRect(toFinePixel(centerX + dx), toFinePixel(centerY + dy), 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// A row of round tree tops that touch each other, like a forest seen from far away.
// getGroundY(x) gives the ground line under the trees. The tops are minRadius to maxRadius big.
// colorSets is a list of bush colors (3 shades each, dark first). Each top picks one at random.
// The bottoms of the tops leave gaps, so draw the ground over them after this.
// fromX and toX limit the row to a part of the width.
function drawTreeline(getGroundY, minRadius, maxRadius, colorSets, fromX = 0, toX = WIDTH) {
  const spots = getTreelineSpots(getGroundY, minRadius, maxRadius, colorSets.length, fromX, toX);
  spots.forEach((spot) => {
    drawBush(spot.x, spot.groundY, spot.radius, colorSets[spot.colorIndex]);
  });
}

// Where the tops of a tree line go: { x, groundY, radius, colorIndex } for each top, left to right.
// colorIndex picks one of colorSetCount color sets.
function getTreelineSpots(getGroundY, minRadius, maxRadius, colorSetCount, fromX, toX) {
  const spots = [];
  let x = fromX - maxRadius;
  let index = 0;
  while (x < toX + maxRadius) {
    // pseudoRandom keeps the size and color of each top the same in every frame.
    const radius = Math.round(minRadius + pseudoRandom(index, 7) * (maxRadius - minRadius));
    const colorIndex = Math.floor(pseudoRandom(index, 3) * colorSetCount);
    spots.push({ x, groundY: getGroundY(x), radius, colorIndex });
    x += Math.round(radius * 1.2);
    index++;
  }
  return spots;
}

// Stroke trees, inspired by tree drawings on Instagram.
// The crown is a few clumps of leaves. Each clump is shaded like a ball: a dark rim at the
// bottom right, lighter layers toward the top left, and light leaf dabs on top.

// The shapes of a leaf dab, in fine pixels. "#" is a pixel, "." is empty.
const LEAF_DABS = [
  [".##", "###", ".#."],
  ["##.", "###", ".##"],
  [".#", "##", "#."],
  ["###", "##."],
  ["##", "##"],
].map(pictureToCells);

// Where the leaf clumps sit in the crown. dx, dy and size are parts of the crown radius.
// Front clumps are drawn after the trunk and limbs, so they cover them.
// The limbs grow up into the other clumps and show in front of them, as in the inspiration.
const CROWN_CLUMPS = [
  { dx: 0, dy: -0.75, size: 0.55, isFront: false },
  { dx: -0.55, dy: -0.25, size: 0.55, isFront: false },
  { dx: 0.55, dy: -0.3, size: 0.52, isFront: false },
  { dx: -0.75, dy: 0.3, size: 0.46, isFront: true },
  { dx: 0.72, dy: 0.32, size: 0.46, isFront: true },
  { dx: 0.05, dy: 0.2, size: 0.4, isFront: false },
  // Fills the gap in the middle of the crown, between the top clump and the clumps below it.
  { dx: 0, dy: -0.3, size: 0.45, isFront: false },
];

// A stone pine (umbrella pine): a wide, flat crown of clumps side by side. The limbs fan out to it
// from the fork, under the crown.
const UMBRELLA_CLUMPS = [
  { dx: -0.85, dy: 0.08, size: 0.3, isFront: true },
  { dx: -0.5, dy: -0.08, size: 0.36, isFront: false },
  { dx: 0, dy: -0.14, size: 0.4, isFront: false },
  { dx: 0.5, dy: -0.08, size: 0.36, isFront: false },
  { dx: 0.85, dy: 0.08, size: 0.3, isFront: true },
];

// The shapes of a stroke tree, as parts of its height: forkShare and crownShare are how high the fork
// and the middle of the crown are, radiusShare is the radius of the crown. clumps are its leaf clumps.
// A crown can also give trunkShare, how thick the trunk is at its foot (0.09 when not given), and
// trunkTwist, how far the middle of the trunk bends to the left (0 when not given: a straight trunk).
const ROUND_CROWN = { forkShare: 0.35, crownShare: 0.66, radiusShare: 0.33, clumps: CROWN_CLUMPS };
// A long bare trunk and a wide, flat crown on top.
export const UMBRELLA_CROWN = {
  forkShare: 0.62,
  crownShare: 0.84,
  radiusShare: 0.4,
  clumps: UMBRELLA_CLUMPS,
};

// An olive tree: a short, thick, twisted trunk that forks low, and a wide, loose crown of clumps with
// sky between them. Two low clumps hang in front of the limbs.
const OLIVE_CLUMPS = [
  { dx: -0.78, dy: 0.12, size: 0.34, isFront: false },
  { dx: -0.32, dy: -0.28, size: 0.4, isFront: false },
  { dx: 0.36, dy: -0.22, size: 0.38, isFront: false },
  { dx: 0.82, dy: 0.1, size: 0.32, isFront: false },
  { dx: -0.4, dy: 0.32, size: 0.28, isFront: true },
  { dx: 0.44, dy: 0.34, size: 0.26, isFront: true },
];
export const OLIVE_CROWN = {
  forkShare: 0.3,
  crownShare: 0.62,
  radiusShare: 0.46,
  clumps: OLIVE_CLUMPS,
  trunkShare: 0.12,
  trunkTwist: 0.07,
};

// The first 3 shades of a clump. Each layer is smaller and moved further to the top left
// than the one before. shift and size are parts of the clump radius.
const CLUMP_LAYERS = [
  { shift: 0, size: 1 },
  { shift: 0.15, size: 0.8 },
  { shift: 0.3, size: 0.55 },
];

// Picks a random point within distance of a center, on a whole fine pixel.
function getRandomPointNear(centerX, centerY, distance) {
  const angle = Math.random() * 2 * Math.PI;
  return {
    x: toFinePixel(centerX + Math.cos(angle) * distance),
    y: toFinePixel(centerY + Math.sin(angle) * distance),
  };
}

function getRandomLeafDab() {
  return LEAF_DABS[Math.floor(Math.random() * LEAF_DABS.length)];
}

// Leaf dabs around the edge of a circle, so the edge looks ragged, like single strokes.
function makeEdgeDabs(centerX, centerY, radius) {
  const dabs = [];
  const dabCount = radius * 3 * PIXELS_PER_STEP;
  for (let i = 0; i < dabCount; i++) {
    const distance = radius * (0.75 + Math.random() * 0.4);
    const point = getRandomPointNear(centerX, centerY, distance);
    dabs.push({ x: point.x, y: point.y, cells: getRandomLeafDab() });
  }
  return dabs;
}

// The lightest leaf dabs, spread over the top left of a clump.
function makeLightDabs(clump) {
  const dabs = [];
  const centerX = clump.x - clump.radius * 0.3;
  const centerY = clump.y - clump.radius * 0.35;
  const dabCount = Math.round(clump.radius * 1.75 * PIXELS_PER_STEP);
  for (let i = 0; i < dabCount; i++) {
    const distance = Math.sqrt(Math.random()) * clump.radius * 0.55;
    const point = getRandomPointNear(centerX, centerY, distance);
    dabs.push({ x: point.x, y: point.y, cells: getRandomLeafDab() });
  }
  return dabs;
}

// Plans a stroke tree: where its fork, leaf clumps and leaf dabs go. crown is its shape (ROUND_CROWN
// or UMBRELLA_CROWN). The dabs are random, so call this once at the start and not every frame.
export function makeStrokeTree(x, baseY, height, crown = ROUND_CROWN) {
  const forkY = baseY - Math.round(height * crown.forkShare);
  const crownRadius = height * crown.radiusShare;
  const crownY = baseY - height * crown.crownShare;

  const clumps = crown.clumps.map((clump) => {
    return {
      x: Math.round(x + clump.dx * crownRadius),
      y: Math.round(crownY + clump.dy * crownRadius),
      radius: Math.round(clump.size * crownRadius),
      isFront: clump.isFront,
    };
  });

  // Top clumps go first, so the lower clumps are drawn in front of them.
  clumps.sort((a, b) => a.y - b.y);

  clumps.forEach((clump) => {
    clump.layers = CLUMP_LAYERS.map((layer, shade) => {
      const layerX = Math.round(clump.x - layer.shift * clump.radius);
      const layerY = Math.round(clump.y - layer.shift * clump.radius * 1.2);
      const radius = Math.max(1, Math.round(layer.size * clump.radius));
      return {
        shade: shade,
        x: layerX,
        y: layerY,
        radius: radius,
        edgeDabs: makeEdgeDabs(layerX, layerY, radius),
      };
    });
    clump.lightDabs = makeLightDabs(clump);
  });

  // The trunk is wide at the bottom and thinner at the fork. A limb grows from the fork
  // part of the way to each back clump. The clump's light dabs hide its end.
  const trunkWidth = Math.max(3.5, toFinePixel(height * (crown.trunkShare ?? 0.09)));
  const forkWidth = toFinePixel(trunkWidth * 0.6);
  const trunkTwist = crown.trunkTwist ?? 0;
  const trunkMiddleX = toFinePixel(x - height * trunkTwist);
  const limbs = clumps
    .filter((clump) => !clump.isFront)
    .map((clump) => {
      return {
        toX: x + (clump.x - x) * 0.6,
        toY: forkY + (clump.y - forkY) * 0.6,
        // A limb that goes almost straight up stays behind the leaves, so the tree looks like \i/.
        isMiddle: Math.abs(clump.x - x) < crownRadius * 0.2,
      };
    });

  return { x, baseY, forkY, trunkWidth, forkWidth, trunkTwist, trunkMiddleX, clumps, limbs };
}

// A stroke tree as a model, with a grass tuft at its foot. getLeaves(colors) gives its 4 leaf shades.
// getFallenColors(colors), when given, gives the colors of the leaves or petals that lie on the ground
// under the tree, or null for none (see drawFallenUnderTree).
// The season's colors need the trunk colors and grassTuft.
// The name keeps the cached picture of each tree apart. crown is its shape (see makeStrokeTree).
export function makeStrokeTreeModel(
  name,
  x,
  baseY,
  height,
  getLeaves,
  getFallenColors = null,
  crown = ROUND_CROWN,
) {
  // The tree plans its leaves from a fixed seed, so it does not depend on the order the files load in.
  const tree = withSeededRandom(100000 + x, () => makeStrokeTree(x, baseY, height, crown));
  const drawTree = (colors) => {
    if (getFallenColors !== null) {
      drawFallenUnderTree(tree.x, tree.baseY, height, getFallenColors(colors));
    }
    drawStrokeTree(tree, getStrokeTreeColors(colors, getLeaves(colors)));
    // A tree could stand below the bottom edge of the world, so keep the grass in the world.
    drawGrassTuft(tree.x, Math.min(tree.baseY, WORLD_HEIGHT - 1), 16, colors.grassTuft);
  };
  return makeWindyTreeModel(name, tree, getStrokeTreeBox(tree), drawTree);
}

// A model of a tree that stands still in the cached land, and in a strong wind (colors.isStrongWind, see
// world-view.js) sways in every frame instead. drawTree(colors) draws the whole tree.
export function makeWindyTreeModel(name, tree, box, drawTree) {
  const draw = (colors) => {
    if (colors.isStrongWind !== true) {
      drawTree(colors);
    }
  };
  const drawEachFrame = (colors, time) => {
    if (colors.isStrongWind === true) {
      drawSwayingTree(name, tree, box, time, drawTree, colors);
    }
  };
  return makeModel(name, box, draw, "front", drawEachFrame);
}

// A leafy tree as a model: a stroke tree with the season's leafyTree colors.
export function makeLeafyTreeModel(name, x, baseY, height) {
  return makeStrokeTreeModel(name, x, baseY, height, (colors) => colors.leafyTree);
}

// Fallen leaves or petals on the ground under a tree: a flat oval of small dabs around the foot of the
// trunk, denser near the trunk, where the crown drops the most. fallenColors is a list of colors, or null
// for none. pseudoRandom keeps the dabs in the same places in every frame.
function drawFallenUnderTree(x, baseY, height, fallenColors) {
  if (fallenColors === null || fallenColors.length === 0) {
    return;
  }
  const dabCount = Math.round(height * 1.8);
  const halfWidth = height * 0.4;
  // A flat oval: the ground is seen from the side. At most 2 steps up and down, so it stays in the box.
  const halfHeight = Math.min(2, Math.max(1, height * 0.03));
  for (let i = 0; i < dabCount; i++) {
    const across = pseudoRandom(x + i, 611) * 2 - 1;
    const nearShare = pseudoRandom(x + i, 612);
    const dx = across * halfWidth * nearShare;
    const dy = (pseudoRandom(x + i, 613) * 2 - 1) * halfHeight * (1 - Math.abs(across) * nearShare);
    const dabY = Math.min(WORLD_HEIGHT - 1, toFinePixel(baseY - FINE_PIXEL + dy));
    ctx.fillStyle = fallenColors[i % fallenColors.length];
    ctx.fillRect(toFinePixel(x + dx), dabY, 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// Room around a tree's box for the leaf dabs at the edge of its crown and the grass at its foot.
const TREE_AREA_MARGIN = 3;

// The area of a tree's own hidden canvas: its box with TREE_AREA_MARGIN around it, in whole steps,
// so the copy stays sharp.
function getTreeArea(box) {
  return {
    x: Math.floor(box.left) - TREE_AREA_MARGIN,
    y: Math.floor(box.top) - TREE_AREA_MARGIN,
    width: Math.ceil(box.width) + 2 * TREE_AREA_MARGIN,
    height: Math.ceil(box.height) + 2 * TREE_AREA_MARGIN,
  };
}

// A stroke tree that stands still but is drawn in every frame, like the trees in a join (see join-trees.js).
// It takes hundreds of fillRect calls, so it is drawn once on its own hidden canvas and copied in each
// frame. It is drawn again when its colors change. cacheName keeps the picture of each tree apart.
export function drawStillStrokeTree(cacheName, tree, colors) {
  const area = getTreeArea(getStrokeTreeBox(tree));
  const treeCanvas = getCachedCanvas(
    cacheName,
    colors,
    (treeColors) => drawStrokeTree(tree, treeColors),
    area,
  );
  ctx.drawImage(treeCanvas, area.x, area.y, area.width, area.height);
}

// A tree in the wind, from its own cached picture, in strips one grid step high. Each strip of the
// crown moves sideways by the sway, more the higher it is, so the crown bends. The trunk stays still,
// like a real trunk in a storm. A stronger wind bends it further (see wind.js), and each tree sways at
// its own moment. drawTree(treeColors) draws the tree for the cache (see getCachedCanvas in canvas.js).
function drawSwayingTree(cacheName, tree, box, time, drawTree, colors) {
  const area = getTreeArea(box);
  const treeCanvas = getCachedCanvas(cacheName + "-swaying", colors, drawTree, area);
  const sway = Math.sin(time * 1.4 + tree.x * 0.07) * (getWindStrength() - 1) * 1.6;
  const crownHeight = tree.forkY - box.top;
  for (let row = 0; row < area.height; row += 1) {
    // 0 at the fork, where the trunk ends, and below it; 1 at the top of the crown.
    const heightShare = Math.max(0, (tree.forkY - (area.y + row)) / crownHeight);
    const offset = toFinePixel(sway * heightShare * heightShare);
    const sourceY = row * PIXELS_PER_STEP;
    const sourceWidth = treeCanvas.width;
    ctx.drawImage(
      treeCanvas,
      0,
      sourceY,
      sourceWidth,
      PIXELS_PER_STEP,
      area.x + offset,
      area.y + row,
      area.width,
      1,
    );
  }
}

function getStrokeTreeBox(tree) {
  let left = tree.x - tree.trunkWidth / 2;
  let right = tree.x + tree.trunkWidth / 2;
  let top = tree.forkY;
  tree.clumps.forEach((clump) => {
    clump.layers.forEach((layer) => {
      left = Math.min(left, layer.x - layer.radius);
      right = Math.max(right, layer.x + layer.radius);
      top = Math.min(top, layer.y - layer.radius);
    });
  });
  return { left, top, width: right - left, height: tree.baseY - top };
}

function drawLeafDabs(dabs) {
  dabs.forEach((dab) => {
    dab.cells.forEach(([column, row]) => {
      ctx.fillRect(dab.x + column * FINE_PIXEL, dab.y + row * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    });
  });
}

// A trunk or limb that gets thinner toward its end. Like the marker trunks in the inspiration,
// it has a light left edge, a middle color, a dark right side and short bark marks.
// colors needs trunkLight, trunk, trunkShade and bark.
export function drawLimb(fromX, fromY, toX, toY, startWidth, endWidth, colors) {
  const length = Math.hypot(toX - fromX, toY - fromY);
  for (let distance = 0; distance <= length; distance += FINE_PIXEL) {
    const share = distance / length;
    const width = Math.max(FINE_PIXEL, toFinePixel(startWidth + (endWidth - startWidth) * share));
    const leftX = toFinePixel(fromX + (toX - fromX) * share - width / 2);
    const y = toFinePixel(fromY + (toY - fromY) * share);

    ctx.fillStyle = colors.trunkShade;
    ctx.fillRect(leftX, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.trunk;
    ctx.fillRect(leftX, y, toFinePixel(width * 0.6), FINE_PIXEL);
    ctx.fillStyle = colors.trunkLight;
    ctx.fillRect(leftX, y, FINE_PIXEL, FINE_PIXEL);

    // pseudoRandom keeps the bark marks in the same places in every frame.
    if (width > 1 && pseudoRandom(leftX, y) > 0.85) {
      ctx.fillStyle = colors.bark;
      ctx.fillRect(leftX + FINE_PIXEL, y, toFinePixel(width * 0.45), FINE_PIXEL);
    }
  }
}

// Draws a clump of leaves, dark to light. The circles are a little smaller than the layer,
// so the edge dabs make the outline.
function drawClumpLayers(clump, leafColors) {
  clump.layers.forEach((layer) => {
    ctx.fillStyle = leafColors[layer.shade];
    drawCircle(layer.x, layer.y, Math.round(layer.radius * 0.8));
    drawLeafDabs(layer.edgeDabs);
  });
}

// The trunk of a stroke tree, from its foot to the fork: straight, or bent at its middle.
function drawTrunk(tree, colors) {
  if (tree.trunkTwist === 0) {
    drawLimb(tree.x, tree.baseY, tree.x, tree.forkY, tree.trunkWidth, tree.forkWidth, colors);
    return;
  }
  const middleY = (tree.baseY + tree.forkY) / 2;
  const middleWidth = toFinePixel((tree.trunkWidth + tree.forkWidth) / 2);
  drawLimb(tree.x, tree.baseY, tree.trunkMiddleX, middleY, tree.trunkWidth, middleWidth, colors);
  drawLimb(tree.trunkMiddleX, middleY, tree.x, tree.forkY, middleWidth, tree.forkWidth, colors);
}

// The colors for drawStrokeTree: the trunk colors from a season's colors, and one set of leaves
// (4 shades, dark first).
export function getStrokeTreeColors(colors, leaves) {
  return {
    trunkLight: colors.trunkLight,
    trunk: colors.trunk,
    trunkShade: colors.trunkShade,
    bark: colors.bark,
    leaves: leaves,
  };
}

// colors needs trunkLight, trunk, trunkShade, bark and leaves (4 shades, dark first).
function drawStrokeTree(tree, colors) {
  const backClumps = tree.clumps.filter((clump) => !clump.isFront);
  const frontClumps = tree.clumps.filter((clump) => clump.isFront);

  // The middle limbs go first, so the back clumps cover them. Then the trunk and the side limbs,
  // in front of the back clumps.
  const middleLimbs = tree.limbs.filter((limb) => limb.isMiddle);
  const sideLimbs = tree.limbs.filter((limb) => !limb.isMiddle);
  middleLimbs.forEach((limb) => {
    drawLimb(tree.x, tree.forkY, limb.toX, limb.toY, tree.forkWidth * 0.7, 1, colors);
  });
  backClumps.forEach((clump) => drawClumpLayers(clump, colors.leaves));
  drawTrunk(tree, colors);
  sideLimbs.forEach((limb) => {
    drawLimb(tree.x, tree.forkY, limb.toX, limb.toY, tree.forkWidth * 0.7, 1, colors);
  });

  // The light dabs of the back clumps cover the ends of the limbs.
  ctx.fillStyle = colors.leaves[3];
  backClumps.forEach((clump) => drawLeafDabs(clump.lightDabs));

  frontClumps.forEach((clump) => {
    drawClumpLayers(clump, colors.leaves);
    ctx.fillStyle = colors.leaves[3];
    drawLeafDabs(clump.lightDabs);
  });
}
