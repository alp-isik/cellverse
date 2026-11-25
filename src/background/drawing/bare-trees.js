// Bare trees: leafy trees in winter, with no leaves. A trunk forks into a few big limbs, each limb
// forks again into thinner branches, and the thinnest twigs end in a fine haze, like a real oak or lime
// tree in a park in January.

import { FINE_PIXEL, HEIGHT, ctx, toFinePixel } from "./canvas.js";
import { withSeededRandom } from "./math.js";
import { drawLine } from "./shapes.js";
import { makeModel } from "./models.js";
import { drawGrassTuft } from "./grass.js";
import { drawLimb, drawSwayingStrokeTree } from "./trees.js";

// How many times a limb forks, from the trunk to the twigs.
const BRANCH_DEPTH = 5;
// A branch shorter than this, in grid steps, does not fork again.
const SHORTEST_FORKING_BRANCH = 3;
// A branch thinner than this, in grid steps, is drawn as a thin twig line, not as a limb with bark.
const THINNEST_LIMB = 1.2;
// The haze dots at the end of each twig, and how far they spread around it, in grid steps.
const HAZE_DOTS_PER_TIP = 9;
const HAZE_SPREAD = 2.5;
// From this fork on, each branch also gets short side twigs along it, so the crown looks dense.
const SIDE_TWIGS_FROM_DEPTH = 3;

// Plans a bare tree: its trunk, its branches and the haze at its twigs.
// It uses Math.random, so call it once, inside withSeededRandom, and not every frame.
export function makeBareTree(x, baseY, height) {
  const forkY = baseY - Math.round(height * 0.35);
  const trunkWidth = Math.max(3, toFinePixel(height * 0.09));
  const forkWidth = toFinePixel(trunkWidth * 0.65);
  const branches = [];
  const tips = [];

  // 3 or 4 big limbs grow from the fork, spread from up-left to up-right, and the middle ones go on up
  // like the trunk. An angle is in radians from straight up: below 0 to the left, above 0 to the right.
  const limbCount = 3 + Math.floor(Math.random() * 2);
  for (let i = 0; i < limbCount; i++) {
    const spreadShare = i / (limbCount - 1) - 0.5;
    const angle = spreadShare * 1.4 + (Math.random() - 0.5) * 0.25;
    // The side limbs are shorter, so the crown gets a round top.
    const length = height * (0.24 - Math.abs(spreadShare) * 0.06 + Math.random() * 0.04);
    planBranch(branches, tips, x, forkY, angle, length, forkWidth * 0.8, 1);
  }

  const hazeDots = [];
  tips.forEach((tip) => {
    for (let i = 0; i < HAZE_DOTS_PER_TIP; i++) {
      hazeDots.push({
        x: toFinePixel(tip.x + (Math.random() - 0.5) * 2 * HAZE_SPREAD),
        y: toFinePixel(tip.y + (Math.random() - 0.6) * 2 * HAZE_SPREAD),
      });
    }
  });

  // Thin branches first, so the thicker ones are drawn in front of them.
  branches.sort((a, b) => a.startWidth - b.startWidth);
  return { x, baseY, forkY, trunkWidth, forkWidth, branches, hazeDots };
}

// Adds a branch from (fromX, fromY), and the branches that fork from its end. Each fork is shorter and
// thinner, and bends a bit back toward straight up, because a tree grows toward the light.
function planBranch(branches, tips, fromX, fromY, angle, length, width, depth) {
  const toX = fromX + Math.sin(angle) * length;
  const toY = fromY - Math.cos(angle) * length;
  const endWidth = width * 0.6;
  branches.push({ fromX, fromY, toX, toY, startWidth: width, endWidth });
  if (depth >= BRANCH_DEPTH || length < SHORTEST_FORKING_BRANCH) {
    tips.push({ x: toX, y: toY });
    return;
  }

  // Mostly 2 forks, sometimes 3, with a middle one.
  const forkAngles = [];
  const spread = 0.3 + Math.random() * 0.3;
  forkAngles.push(angle - spread, angle + spread);
  if (Math.random() < 0.3) {
    forkAngles.push(angle + (Math.random() - 0.5) * 0.2);
  }
  forkAngles.forEach((forkAngle) => {
    const upwardAngle = Math.max(-1.4, Math.min(1.4, forkAngle * 0.88));
    const forkLength = length * (0.62 + Math.random() * 0.18);
    planBranch(branches, tips, toX, toY, upwardAngle, forkLength, endWidth, depth + 1);
  });

  // Short side twigs grow from a thin branch, part of the way along it, to both sides.
  if (depth >= SIDE_TWIGS_FROM_DEPTH) {
    [-1, 1].forEach((side) => {
      const share = 0.3 + Math.random() * 0.4;
      const twigX = fromX + (toX - fromX) * share;
      const twigY = fromY + (toY - fromY) * share;
      const twigAngle = angle + side * (0.6 + Math.random() * 0.4);
      const twigLength = length * (0.3 + Math.random() * 0.2);
      const twigEnd = { x: twigX + Math.sin(twigAngle) * twigLength, y: twigY - Math.cos(twigAngle) * twigLength };
      branches.push({ fromX: twigX, fromY: twigY, toX: twigEnd.x, toY: twigEnd.y, startWidth: endWidth * 0.5, endWidth: endWidth * 0.3 });
      tips.push(twigEnd);
    });
  }
}

// The box around a bare tree: its trunk, its branches and its haze.
function getBareTreeBox(tree) {
  let left = tree.x - tree.trunkWidth / 2;
  let right = tree.x + tree.trunkWidth / 2;
  let top = tree.forkY;
  tree.branches.forEach((branch) => {
    left = Math.min(left, branch.toX);
    right = Math.max(right, branch.toX);
    top = Math.min(top, branch.toY);
  });
  tree.hazeDots.forEach((dot) => {
    left = Math.min(left, dot.x);
    right = Math.max(right, dot.x + FINE_PIXEL);
    top = Math.min(top, dot.y);
  });
  return { left, top, width: right - left, height: tree.baseY - top };
}

// Draws a tree from makeBareTree. colors needs the trunk colors (trunkLight, trunk, trunkShade, bark),
// twig for the thin twigs and twigHaze for the fine haze around them.
export function drawBareTree(tree, colors) {
  ctx.fillStyle = colors.twigHaze;
  tree.hazeDots.forEach((dot) => ctx.fillRect(dot.x, dot.y, FINE_PIXEL, FINE_PIXEL));

  tree.branches.forEach((branch) => {
    if (branch.startWidth < THINNEST_LIMB) {
      ctx.fillStyle = colors.twig;
      drawLine(branch.fromX, branch.fromY, branch.toX, branch.toY, FINE_PIXEL);
    } else {
      drawLimb(branch.fromX, branch.fromY, branch.toX, branch.toY, branch.startWidth, branch.endWidth, colors);
    }
  });
  drawLimb(tree.x, tree.baseY, tree.x, tree.forkY, tree.trunkWidth, tree.forkWidth, colors);
}

// A bare tree as a model, with a grass tuft at its foot, like a stroke tree (see makeStrokeTreeModel in
// trees.js). In calm or light wind it stands still in the cached land. In a strong wind it sways in
// every frame. A copy plans its own branches.
export function makeBareTreeModel(name, x, baseY, height) {
  const makeParts = (tree, cacheName) => {
    const box = getBareTreeBox(tree);
    const drawTree = (colors) => {
      drawBareTree(tree, colors);
      drawGrassTuft(tree.x, Math.min(tree.baseY, HEIGHT - 1), 14, colors.grassTuft);
    };
    const draw = (colors) => {
      if (colors.isStrongWind !== true) {
        drawTree(colors);
      }
    };
    const drawEachFrame = (colors, time) => {
      if (colors.isStrongWind === true) {
        drawSwayingStrokeTree(cacheName, tree, box, time, () => drawTree(colors), colors);
      }
    };
    return { box, draw, drawEachFrame };
  };

  // The tree plans its branches from a fixed seed, so it does not depend on the order the files load in.
  const parts = makeParts(withSeededRandom(200000 + x, () => makeBareTree(x, baseY, height)), name);
  const model = makeModel(name, parts.box, parts.draw, "front", parts.drawEachFrame);
  model.makeVariant = (variant) => {
    const tree = withSeededRandom(variant * 1000 + 200000 + x, () => makeBareTree(x, baseY, height));
    return makeParts(tree, name + "-variant-" + variant);
  };
  return model;
}
