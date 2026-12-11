// The plants of the dark foreground frame (see foreground-frame.js): for each kind of scene, what
// stands in the 4 corners of the screen. This file holds the boughs of the top corners and the table
// of the kinds; the plants of the bottom corners are in ground-plants.js, and the shared shapes in
// frame-shapes.js. A corner function draws in screen steps (320 x 180), as if the whole scene shows.
// It uses only the colors it is given (see the Cache rule in canvas.js).

import { FINE_PIXEL, HEIGHT, ctx, toFinePixel } from "../drawing/canvas.js";
import { pseudoRandom, toRadians } from "../drawing/math.js";
import { drawLine } from "../drawing/shapes.js";
import {
  BRANCH_THICKNESS,
  FOOT_Y,
  LEAF_LENGTH,
  LEFT,
  RIGHT,
  TALLEST_PLANT,
  drawBareTwigs,
  drawBranch,
  drawLeaf,
  fromEdge,
  frontSize,
  getBranchAngle,
  getBranchLength,
  getBranchPoint,
  getDroopingAngle,
  makeBranch,
  makeFrameColors,
  makeSnowyFrameColors,
  makeTwig,
  toSideAngle,
} from "./frame-shapes.js";
import {
  drawAgave,
  drawBigLeafPlant,
  drawBoulder,
  drawBracken,
  drawBrokenBlade,
  drawCattail,
  drawClumps,
  drawDandelion,
  drawDriftwood,
  drawDryLeaves,
  drawDryStalks,
  drawFern,
  drawFiddlehead,
  drawGrassClump,
  drawLowLeaves,
  drawLymeGrass,
  drawReedLeaves,
  drawShellAndPebbles,
  drawSpruceSeedling,
  drawStoneWithCone,
  drawThistle,
} from "./ground-plants.js";

const GRASS_HEIGHT = frontSize(1.5);
const YOUNG_LEAF_LENGTH = frontSize(0.25);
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
const TOP_LEFT_BOUGHS = { boughs: BOUGHS, size: 1 };
const TOP_RIGHT_BOUGHS = { boughs: BOUGHS.slice(0, 1), size: 0.6 };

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
function drawLeafyBranch(colors, side, corner, look, seed) {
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
function drawSpruceBough(colors, side, corner, hasSnow) {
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
function drawHangingFrond(colors, side, footY, reach, tipY, seed) {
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

const SPRING_LOOK = {
  leafLength: YOUNG_LEAF_LENGTH,
  leafGap: 2.5,
  leafSkip: 0.1,
  droop: 0.15,
  hasBlossom: true,
};
// Autumn: fewer leaves with gaps between them, and they hang.
const AUTUMN_LOOK = {
  leafLength: LEAF_LENGTH,
  leafGap: 3,
  leafSkip: 0.2,
  droop: 0.55,
  hasBlossom: false,
};

// The kinds of frame: the base color for makeFrameColors from the scene's day colors, and a function
// for each corner (null leaves the corner empty). Summer has no top branches: the open beach sky.
// At the bottom, each corner has clumps at its foot (d: the middle in steps from the screen edge,
// width, height, and the broad leaves in the near tone), the tall plants of the scene out of them,
// and small details on the ground.
export const FRAME_KINDS = {
  // Spring meadow: twigs with young leaves and blossom; clumps, grass, ferns (one still unrolled) and
  // a dandelion gone to seed.
  meadow: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: (colors) => drawLeafyBranch(colors, LEFT, TOP_LEFT_BOUGHS, SPRING_LOOK, 801),
    topRight: (colors) => drawLeafyBranch(colors, RIGHT, TOP_RIGHT_BOUGHS, SPRING_LOOK, 802),
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 24, height: 15, leaves: 3 },
          { d: 15, width: 20, height: 12, leaves: 2 },
          { d: 27, width: 17, height: 9, leaves: 2 },
          { d: 38, width: 13, height: 6, leaves: 1 },
          { d: 48, width: 9, height: 4, leaves: 0 },
        ],
        803,
      );
      drawGrassClump(colors, LEFT, 0, 44, GRASS_HEIGHT, 804);
      drawFern(colors, LEFT, 26, frontSize(1), 15, frontSize(0.3), colors.plant);
      drawFern(colors, LEFT, 6, frontSize(1.45), 22, frontSize(0.35), colors.plantNear);
      drawFiddlehead(colors, LEFT, 40, frontSize(0.6));
      drawDandelion(colors, LEFT, 50, frontSize(0.45));
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 2, width: 18, height: 11, leaves: 2 },
          { d: 14, width: 16, height: 8, leaves: 1 },
          { d: 26, width: 14, height: 6, leaves: 1 },
          { d: 36, width: 9, height: 4, leaves: 0 },
        ],
        805,
      );
      drawGrassClump(colors, RIGHT, 0, 40, frontSize(1.3), 806);
      drawFern(colors, RIGHT, 4, frontSize(1.1), 15, frontSize(0.3), colors.plantNear);
      drawDandelion(colors, RIGHT, 30, frontSize(0.35));
    },
  },
  // The summer beach: lyme grass in tufts, a stub of driftwood, a shell and pebbles.
  beach: {
    makeColors: (colors) => makeFrameColors(colors.palmLeafBack),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 3, width: 12, height: 6, leaves: 0 },
          { d: 12, width: 10, height: 5, leaves: 0 },
          { d: 20, width: 9, height: 4, leaves: 0 },
        ],
        840,
      );
      drawLymeGrass(colors, LEFT, 0, 52, frontSize(1.4), 807);
      drawDriftwood(colors, LEFT);
      drawShellAndPebbles(colors, LEFT, 30);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 3, width: 10, height: 5, leaves: 0 },
          { d: 11, width: 10, height: 4, leaves: 0 },
          { d: 19, width: 9, height: 3, leaves: 0 },
        ],
        842,
      );
      drawLymeGrass(colors, RIGHT, 0, 36, frontSize(1.2), 808);
      drawShellAndPebbles(colors, RIGHT, 24);
    },
  },
  // The summer lake: reeds and cattails, and pebbles of the shore.
  lake: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 20, height: 10, leaves: 0 },
          { d: 16, width: 16, height: 8, leaves: 1 },
          { d: 30, width: 14, height: 6, leaves: 1 },
          { d: 42, width: 10, height: 4, leaves: 0 },
        ],
        809,
      );
      drawReedLeaves(colors, LEFT, 0, 34, frontSize(1.5), 810);
      drawCattail(colors, LEFT, 3, TALLEST_PLANT, 1.5);
      drawCattail(colors, LEFT, 11, frontSize(1.45), 3);
      drawCattail(colors, LEFT, 20, frontSize(1.2), 2);
      drawGrassClump(colors, LEFT, 28, 54, frontSize(0.9), 811);
      drawShellAndPebbles(colors, LEFT, 50);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 4, width: 16, height: 8, leaves: 1 },
          { d: 16, width: 12, height: 5, leaves: 0 },
        ],
        843,
      );
      drawReedLeaves(colors, RIGHT, 0, 26, frontSize(1.4), 812);
      drawCattail(colors, RIGHT, 6, frontSize(1.5), -1.5);
      drawCattail(colors, RIGHT, 14, frontSize(1.2), -1);
    },
  },
  // The lawn of the bay, a park: grass, the ribbed leaves of a plantain and a dandelion.
  lawn: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 3, width: 16, height: 7, leaves: 1 },
          { d: 16, width: 14, height: 5, leaves: 1 },
          { d: 30, width: 12, height: 4, leaves: 0 },
        ],
        834,
      );
      drawGrassClump(colors, LEFT, 0, 50, frontSize(1), 813);
      drawLowLeaves(colors, LEFT, 24, [-35, -70, -115], frontSize(0.5));
      drawDandelion(colors, LEFT, 42, frontSize(0.35));
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 4, width: 14, height: 6, leaves: 1 },
          { d: 15, width: 10, height: 4, leaves: 0 },
        ],
        844,
      );
      drawGrassClump(colors, RIGHT, 0, 36, frontSize(0.9), 814);
    },
  },
  // The paved quay of the harbour: only a weed in a crack of the paving.
  paved: {
    makeColors: (colors) => makeFrameColors(colors.farBush[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawGrassClump(colors, LEFT, 4, 10, frontSize(0.35), 815, FINE_PIXEL);
      drawDandelion(colors, LEFT, 8, 0);
    },
    bottomRight: null,
  },
  // The rainforest: hanging palm fronds; big leaves on long stalks, one split like a monstera, and a
  // fern.
  jungle: {
    makeColors: (colors) => makeFrameColors(colors.jungleTree[0]),
    topLeft: (colors) => {
      drawHangingFrond(colors, LEFT, -2, 88, 30, 832);
      drawHangingFrond(colors, LEFT, 24, 50, 46, 837);
      drawHangingFrond(colors, LEFT, 10, 70, 22, 839);
    },
    topRight: (colors) => drawHangingFrond(colors, RIGHT, -2, 44, 12, 838),
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 22, height: 13, leaves: 3 },
          { d: 17, width: 18, height: 10, leaves: 2 },
          { d: 31, width: 14, height: 7, leaves: 2 },
          { d: 43, width: 10, height: 5, leaves: 1 },
        ],
        833,
      );
      drawGrassClump(colors, LEFT, 0, 54, frontSize(1.1), 816);
      drawBigLeafPlant(colors, LEFT, 24, frontSize(0.9), frontSize(0.7), 75);
      drawFern(colors, LEFT, 34, frontSize(0.9), 14, frontSize(0.35), colors.plant);
      drawBigLeafPlant(colors, LEFT, 3, frontSize(1.4), frontSize(0.9), 70, {
        color: colors.plantNear,
        edge: "split",
      });
      drawBigLeafPlant(colors, LEFT, 14, frontSize(1.1), frontSize(0.8), 45, {
        color: colors.plantNear,
      });
      drawBigLeafPlant(colors, LEFT, 32, frontSize(0.7), frontSize(0.6), 60, {
        color: colors.plantNear,
      });
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 2, width: 18, height: 10, leaves: 2 },
          { d: 16, width: 14, height: 7, leaves: 1 },
        ],
        817,
      );
      drawBigLeafPlant(colors, RIGHT, 16, frontSize(0.8), frontSize(0.6), 50);
      drawBigLeafPlant(colors, RIGHT, 5, frontSize(1.2), frontSize(0.75), 60, {
        color: colors.plantNear,
        edge: "split",
      });
      drawFern(colors, RIGHT, 24, frontSize(0.8), 10, frontSize(0.3), colors.plantNear);
    },
  },
  // Autumn hills: a branch with few leaves, bare twigs; clumps, dry grass (some broken), bracken,
  // fallen leaves, a stone with a pine cone and a bare bush.
  autumnHills: {
    makeColors: (colors) => makeFrameColors(colors.orangeLeaves[0]),
    topLeft: (colors) => drawLeafyBranch(colors, LEFT, TOP_LEFT_BOUGHS, AUTUMN_LOOK, 818),
    topRight: (colors) => {
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, -3), 3, toSideAngle(RIGHT, 20), 13, 1.5, 5, 819);
    },
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 22, height: 13, leaves: 1 },
          { d: 16, width: 18, height: 10, leaves: 1 },
          { d: 29, width: 14, height: 7, leaves: 0 },
          { d: 40, width: 10, height: 5, leaves: 0 },
        ],
        820,
      );
      drawGrassClump(colors, LEFT, 0, 52, GRASS_HEIGHT, 821);
      drawBrokenBlade(colors, LEFT, 22, frontSize(0.9));
      drawBracken(colors, LEFT, 30, frontSize(1), 18);
      drawBracken(colors, LEFT, 8, frontSize(1.3), 26);
      drawStoneWithCone(colors, LEFT, 46);
      drawDryLeaves(colors, LEFT, [
        { d: 36, rise: 2.5 },
        { d: 55, rise: 0 },
        { d: 20, rise: 6 },
      ]);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 5, width: 16, height: 8, leaves: 0 },
          { d: 18, width: 14, height: 6, leaves: 0 },
          { d: 28, width: 9, height: 4, leaves: 0 },
        ],
        845,
      );
      drawGrassClump(colors, RIGHT, 8, 40, frontSize(1.2), 822);
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, 7), FOOT_Y, toSideAngle(RIGHT, -75), 9, 1.5, 3, 823);
      drawBrokenBlade(colors, RIGHT, 30, frontSize(0.7));
      drawDryLeaves(colors, RIGHT, [
        { d: 34, rise: 0 },
        { d: 3, rise: 0.5 },
      ]);
    },
  },
  // The hot desert: no boughs, the open sky; low clumps of dry grass, a small agave, a boulder and
  // pebbles.
  desert: {
    makeColors: (colors) => makeFrameColors(colors.shrub[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 3, width: 16, height: 7, leaves: 0 },
          { d: 15, width: 10, height: 4, leaves: 0 },
          { d: 26, width: 12, height: 5, leaves: 0 },
          { d: 38, width: 9, height: 3, leaves: 0 },
        ],
        853,
      );
      drawGrassClump(colors, LEFT, 0, 12, frontSize(0.9), 854);
      drawAgave(colors, LEFT, 16, frontSize(0.75));
      drawGrassClump(colors, LEFT, 24, 42, frontSize(0.6), 855);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 2, width: 12, height: 6, leaves: 0 },
          { d: 17, width: 8, height: 3, leaves: 0 },
          { d: 26, width: 10, height: 4, leaves: 0 },
        ],
        856,
      );
      drawGrassClump(colors, RIGHT, 0, 10, frontSize(0.8), 857);
      drawBoulder(colors, RIGHT, 8);
      drawGrassClump(colors, RIGHT, 20, 30, frontSize(0.5), 858);
    },
  },
  // The dry summer hills: no boughs, the open sky; clumps of gold grass, a thistle, dry stalks and a
  // stone.
  dryHills: {
    makeColors: (colors) => makeFrameColors(colors.oliveLeaf[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 22, height: 12, leaves: 0 },
          { d: 16, width: 18, height: 9, leaves: 0 },
          { d: 29, width: 14, height: 6, leaves: 0 },
          { d: 40, width: 10, height: 4, leaves: 0 },
        ],
        859,
      );
      drawGrassClump(colors, LEFT, 0, 50, GRASS_HEIGHT, 860);
      drawThistle(colors, LEFT, 12, frontSize(1.4));
      drawDryStalks(colors, LEFT, 26, 44, frontSize(1.1), 861);
      drawStoneWithCone(colors, LEFT, 46);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 3, width: 18, height: 9, leaves: 0 },
          { d: 16, width: 14, height: 6, leaves: 0 },
          { d: 27, width: 10, height: 4, leaves: 0 },
        ],
        862,
      );
      drawGrassClump(colors, RIGHT, 0, 38, frontSize(1.3), 863);
      drawThistle(colors, RIGHT, 22, frontSize(1));
    },
  },
  // The snowy winter forest: spruce boughs with snow; dry stalks with snow on their heads, tufts of
  // grass and a small spruce out of snow mounds.
  snowyForest: {
    makeColors: (colors) => makeSnowyFrameColors(colors.pineShadow[0], colors.snow[1]),
    topLeft: (colors) => drawSpruceBough(colors, LEFT, TOP_LEFT_BOUGHS, true),
    topRight: (colors) => drawSpruceBough(colors, RIGHT, TOP_RIGHT_BOUGHS, true),
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 24, height: 14, leaves: 0 },
          { d: 15, width: 20, height: 12, leaves: 0 },
          { d: 28, width: 18, height: 9, leaves: 0 },
          { d: 41, width: 14, height: 6, leaves: 0 },
        ],
        846,
      );
      drawDryStalks(colors, LEFT, 1, 46, frontSize(1.5), 824);
      drawSpruceSeedling(colors, LEFT, 31, HEIGHT - 3);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 2, width: 20, height: 11, leaves: 0 },
          { d: 14, width: 16, height: 8, leaves: 0 },
          { d: 26, width: 12, height: 5, leaves: 0 },
        ],
        849,
      );
      drawDryStalks(colors, RIGHT, 1, 32, frontSize(1.2), 825);
    },
  },
  // The park of a mild winter: bare twigs and a dark yew sprig, no snow; clumps, dry grass, dry
  // stalks, fallen leaves, a stone and a bare bush.
  winterPark: {
    makeColors: (colors) => makeFrameColors(colors.farEvergreen[0]),
    topLeft: (colors) => {
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(LEFT, -3), 4, 12, 26, BRANCH_THICKNESS, 6, 826);
      drawBareTwigs(fromEdge(LEFT, -3), 30, 25, 16, 2, 5, 835);
      drawBareTwigs(fromEdge(LEFT, -3), 48, 10, 10, 1.5, 4, 841);
    },
    topRight: (colors) => drawSpruceBough(colors, RIGHT, TOP_RIGHT_BOUGHS, false),
    bottomLeft: (colors) => {
      drawClumps(
        colors,
        LEFT,
        [
          { d: 2, width: 20, height: 11, leaves: 1 },
          { d: 15, width: 16, height: 8, leaves: 1 },
          { d: 28, width: 14, height: 6, leaves: 0 },
          { d: 40, width: 10, height: 4, leaves: 0 },
        ],
        827,
      );
      drawGrassClump(colors, LEFT, 0, 50, frontSize(1.3), 828);
      drawDryStalks(colors, LEFT, 26, 48, frontSize(1.2), 829);
      drawStoneWithCone(colors, LEFT, 44);
      drawDryLeaves(colors, LEFT, [
        { d: 22, rise: 4 },
        { d: 54, rise: 0 },
      ]);
    },
    bottomRight: (colors) => {
      drawClumps(
        colors,
        RIGHT,
        [
          { d: 4, width: 16, height: 8, leaves: 0 },
          { d: 16, width: 14, height: 6, leaves: 0 },
        ],
        852,
      );
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, 7), FOOT_Y, toSideAngle(RIGHT, -75), 9, 1.5, 3, 830);
      drawGrassClump(colors, RIGHT, 8, 38, frontSize(1), 831);
      drawDryLeaves(colors, RIGHT, [{ d: 30, rise: 0 }]);
    },
  },
};
