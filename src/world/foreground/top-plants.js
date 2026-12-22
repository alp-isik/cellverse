// The plants of the top corners of the dark foreground frame (see frame-kinds.js): boughs that hang in
// from the corner, with leaves or needles, and palm fronds. They are given for the left side, and turned
// for the right side.

import { pseudoRandom, toRadians } from "../../core/math.js";
import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { drawLine } from "../drawing/shapes.js";
import {
  BRANCH_THICKNESS,
  drawBranch,
  drawLeaf,
  fromEdge,
  frontSize,
  getBranchAngle,
  getBranchLength,
  getBranchPoint,
  getDroopingAngle,
  makeBranch,
  makeTwig,
  toSideAngle,
} from "./frame-shapes.js";

const LEAF_STALK = frontSize(0.1);
const NEEDLE_LENGTH = frontSize(0.4);

// The boughs that hang in from a top corner, given for the left side at size 1: the y where a bough
// comes in at the screen edge, where its tip is (reach, tipY), its sag, and its twigs: where they
// leave the bough (share), their angle and length. The twigs near the edge hang the lowest, and two
// shorter boughs fill the corner lower down, so the corner is heaviest at the edge. At size 1 the
// tips stay left of x 100, out of the middle third of the screen, and above y 66.
const BOUGHS = [
  {
    y: 4,
    reach: 90,
    tipY: 20,
    sag: 6,
    twigs: [
      { share: 0.05, angle: 85, length: 30 },
      { share: 0.14, angle: 65, length: 24 },
      { share: 0.22, angle: -35, length: 12 },
      { share: 0.3, angle: 75, length: 22 },
      { share: 0.38, angle: -15, length: 14 },
      { share: 0.47, angle: 55, length: 20 },
      { share: 0.56, angle: -30, length: 11 },
      { share: 0.64, angle: 40, length: 16 },
      { share: 0.74, angle: 70, length: 12 },
      { share: 0.84, angle: 20, length: 12 },
      { share: 0.93, angle: 50, length: 8 },
    ],
  },
  {
    y: 26,
    reach: 62,
    tipY: 40,
    sag: 3,
    twigs: [
      { share: 0.12, angle: 80, length: 20 },
      { share: 0.28, angle: -30, length: 11 },
      { share: 0.42, angle: 60, length: 17 },
      { share: 0.58, angle: -15, length: 10 },
      { share: 0.72, angle: 45, length: 13 },
      { share: 0.86, angle: 20, length: 8 },
    ],
  },
  {
    y: 46,
    reach: 32,
    tipY: 54,
    sag: 2,
    twigs: [
      { share: 0.3, angle: 70, length: 10 },
      { share: 0.6, angle: 35, length: 9 },
      { share: 0.85, angle: -20, length: 6 },
    ],
  },
];

// The boughs of each top corner and their size. The top right has only the top bough, smaller, so
// it ends above y 30 and the northern lights and the dusk sky stay clear.
export const TOP_LEFT_BOUGHS = { boughs: BOUGHS, size: 1 };
export const TOP_RIGHT_BOUGHS = { boughs: BOUGHS.slice(0, 1), size: 0.6 };

// The branches of a bough, scaled and turned for the side: the main branch and its twigs.
function makeBough(bough, side, size) {
  const main = makeBranch(
    fromEdge(side, -3),
    bough.y * size,
    fromEdge(side, bough.reach * size),
    bough.tipY * size,
    bough.sag * size,
    BRANCH_THICKNESS,
  );
  const twigs = bough.twigs.map((place) => {
    const foot = getBranchPoint(main, place.share);
    const angle = toSideAngle(side, place.angle);
    return makeTwig(foot.x, foot.y, angle, place.length * size, 1, FINE_PIXEL * 2);
  });
  return { main, twigs };
}

// Leafy boughs that hang in from a top corner. corner is TOP_LEFT_BOUGHS or TOP_RIGHT_BOUGHS.
// look: leafLength, leafGap (steps between the leaves on a twig), leafSkip (the share of leaves left
// out, for gaps), droop (0 to 1: how much the leaves hang down) and hasBlossom.
export function drawLeafyBranch(colors, side, corner, look, seed) {
  let leafIndex = 0;
  corner.boughs.forEach((bough) => {
    const { main, twigs } = makeBough(bough, side, corner.size);
    ctx.fillStyle = colors.plant;
    drawBranch(main);
    twigs.forEach((twig) => drawBranch(twig));
    leafIndex = drawLeavesOnBough(colors, main, twigs, look, seed, leafIndex);
  });
}

// The leaves on the twigs and on the outer part of the main branch of a bough, one at a time on
// alternate sides, each on a short stalk, so the sky shows between them and each leaf reads as a
// leaf. leafIndex counts the leaves of the corner, so each leaf has its own fixed random numbers.
// Returns the new count.
function drawLeavesOnBough(colors, main, twigs, look, seed, leafIndex) {
  const leafPaths = twigs.map((twig) => ({ branch: twig, fromShare: 0.2 }));
  leafPaths.push({ branch: main, fromShare: 0.5 });
  leafPaths.forEach((path) => {
    const length = getBranchLength(path.branch);
    const from = length * path.fromShare;
    for (let along = from; along <= length; along += look.leafGap) {
      leafIndex++;
      if (pseudoRandom(leafIndex, seed) < look.leafSkip) {
        continue;
      }
      const point = getBranchPoint(path.branch, along / length);
      const pathAngle = getBranchAngle(path.branch, along / length);
      // The leaves grow forward from the twig and hang down a bit.
      let sideAngle = pathAngle + 60;
      if (leafIndex % 2 === 0) {
        sideAngle = pathAngle - 60;
      }
      const angle = getDroopingAngle(sideAngle, look.droop);
      const stalkX = point.x + Math.cos(toRadians(angle)) * LEAF_STALK;
      const stalkY = point.y + Math.sin(toRadians(angle)) * LEAF_STALK;
      ctx.fillStyle = colors.plant;
      drawLine(point.x, point.y, stalkX, stalkY, FINE_PIXEL);
      drawLeaf(stalkX, stalkY, angle, look.leafLength, look.leafLength * 0.5, colors);
    }
    if (look.hasBlossom) {
      drawBlossom(colors, path.branch.x1, path.branch.y1);
    }
  });
  return leafIndex;
}

// A few blossom dots around a twig tip.
function drawBlossom(colors, x, y) {
  ctx.fillStyle = colors.blossom;
  ctx.fillRect(toFinePixel(x), toFinePixel(y - 1), FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(toFinePixel(x - 1), toFinePixel(y), FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(toFinePixel(x + 1), toFinePixel(y + FINE_PIXEL), FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(toFinePixel(x), toFinePixel(y + 1.5), FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.plant;
}

// A shoot of a spruce or a yew: a twig with needle strokes on both sides that point forward and
// down. With snow, its top edge gets lumps of snow.
function drawNeedleShoot(colors, shoot, needleLength, hasSnow) {
  ctx.fillStyle = colors.plant;
  drawBranch(shoot);
  const length = getBranchLength(shoot);
  for (let along = FINE_PIXEL; along <= length; along += FINE_PIXEL) {
    const share = along / length;
    const point = getBranchPoint(shoot, share);
    const angle = getBranchAngle(shoot, share);
    // Every other needle is a bit shorter, so the edge of the shoot is ragged.
    let needle = needleLength * (1 - 0.5 * share);
    if (Math.round(along / FINE_PIXEL) % 2 === 0) {
      needle *= 0.7;
    }
    for (const needleAngle of [angle - 45, getDroopingAngle(angle + 60, 0.3)]) {
      const tipX = point.x + Math.cos(toRadians(needleAngle)) * needle;
      const tipY = point.y + Math.sin(toRadians(needleAngle)) * needle;
      drawLine(point.x, point.y, tipX, tipY, FINE_PIXEL);
    }
  }
  if (!hasSnow) {
    return;
  }
  ctx.fillStyle = colors.snow;
  for (let along = 1; along <= length - 1; along += 2.5) {
    const point = getBranchPoint(shoot, along / length);
    const needle = needleLength * (1 - (0.5 * along) / length);
    const top = toFinePixel(point.y - needle * 0.75);
    ctx.fillRect(toFinePixel(point.x - 1.5), top, 3.5, 1);
    ctx.fillRect(toFinePixel(point.x - 1), top - FINE_PIXEL, 2, FINE_PIXEL);
  }
  ctx.fillStyle = colors.plant;
}

// Spruce boughs that hang in from a top corner, with snow or without. corner is TOP_LEFT_BOUGHS or
// TOP_RIGHT_BOUGHS.
export function drawSpruceBough(colors, side, corner, hasSnow) {
  corner.boughs.forEach((bough) => {
    const { main, twigs } = makeBough(bough, side, corner.size);
    drawNeedleShoot(colors, main, NEEDLE_LENGTH, hasSnow);
    twigs.forEach((shoot, i) => {
      // Snow stays only on the shoots that are close to level.
      const isLevel = Math.abs(bough.twigs[i].angle) < 30;
      drawNeedleShoot(colors, shoot, NEEDLE_LENGTH * 0.85, hasSnow && isLevel);
    });
  });
}

// A palm frond that hangs in from a top corner: a long rib from footY at the screen edge to its tip
// at (reach, tipY), with leaflets that hang down.
export function drawHangingFrond(colors, side, footY, reach, tipY, seed) {
  ctx.fillStyle = colors.plant;
  const rib = makeBranch(
    fromEdge(side, -4),
    footY,
    fromEdge(side, reach),
    tipY,
    -4,
    BRANCH_THICKNESS,
  );
  drawBranch(rib);
  const length = getBranchLength(rib);
  let i = 0;
  for (let along = length * 0.1; along <= length; along += 2.5) {
    const share = along / length;
    const point = getBranchPoint(rib, share);
    const ribAngle = getBranchAngle(rib, share);
    const leaflet = frontSize(0.95) * (1.1 - 0.6 * share);
    const angle = getDroopingAngle(ribAngle + 40 + 20 * pseudoRandom(i, seed), 0.5);
    drawLeaf(point.x, point.y, angle, leaflet, 1.5, colors);
    // The leaflets on the upper side are short: the rest is off the screen.
    drawLeaf(point.x, point.y, ribAngle - 50, leaflet * 0.5, 1, colors);
    i++;
  }
}
