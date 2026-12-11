// The plants of the dark foreground frame (see foreground-frame.js): for each kind of scene, what
// stands in the 4 corners of the screen. A corner function draws in screen steps (320 x 180), as if
// the whole scene shows. It uses only the colors it is given (see the Cache rule in canvas.js).
// The plants stand just in front of the front edge of the world, closer to the camera, so they use
// the scale there (see sizes.js), made a bit bigger.

import { FINE_PIXEL, HEIGHT, WIDTH, WORLD_HEIGHT, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom, toRadians } from "../drawing/math.js";
import { drawColorPicture, drawLine, mirrorPicture } from "../drawing/shapes.js";
import { metersToSteps } from "../drawing/sizes.js";

// The frame plants are closer to the camera than the front edge of the world, so they look this many
// times bigger than a thing of the same size at the front edge (Alp allowed the front plants to look
// bigger, for the perspective).
const CLOSER_THAN_FRONT_EDGE = 1.45;

// The size in steps of a frame plant of this many meters.
function frontSize(meters) {
  return metersToSteps(meters, WORLD_HEIGHT) * CLOSER_THAN_FRONT_EDGE;
}

// The tallest plant: 1.6 m, 22.5 steps on the screen, about 1.5 times an adult on the walk path
// (15 steps).
export const TALLEST_PLANT = frontSize(1.6);
const GRASS_HEIGHT = frontSize(1.5);
const LEAF_LENGTH = frontSize(0.35);
const YOUNG_LEAF_LENGTH = frontSize(0.25);
const LEAF_STALK = frontSize(0.1);
const BRANCH_THICKNESS = frontSize(0.2);
const NEEDLE_LENGTH = frontSize(0.4);

// The plants stand below the screen edge, so the edge cuts their foot.
const FOOT_Y = HEIGHT + 1;

// The frame is near black, with a hint of the scene's color: the scene's darkest plant color mixed
// toward this. The lighter tone is for the leaf veins.
const FRAME_SHADOW = "#0a0d16";
const BLOSSOM = "#f0c8d8";

function makeFrameColors(baseColor) {
  return {
    plant: mixColors(baseColor, FRAME_SHADOW, 0.7),
    plantLight: mixColors(baseColor, FRAME_SHADOW, 0.5),
    blossom: mixColors(BLOSSOM, FRAME_SHADOW, 0.55),
  };
}

// The winter frame has snow on it: the scene's snow in the shade of the frame.
function makeSnowyFrameColors(baseColor, snowColor) {
  return { ...makeFrameColors(baseColor), snow: mixColors(snowColor, FRAME_SHADOW, 0.35) };
}

const LEFT = 1;
const RIGHT = -1;

// The x of a point d steps in from the screen edge of a side.
function fromEdge(side, d) {
  if (side === LEFT) {
    return d;
  }
  return WIDTH - d;
}

// An angle in degrees, given for the left side (0 points to the middle of the screen, 90 down, -90
// up), turned for the side.
function toSideAngle(side, angle) {
  if (side === LEFT) {
    return angle;
  }
  return 180 - angle;
}

// A blade of grass, a stalk or a reed. It rises from (x, footY), height tall, and its tip bends lean
// steps sideways. footWidth is its width at the foot: it narrows to one fine pixel. Returns the tip.
function drawBlade(x, footY, height, lean, footWidth = FINE_PIXEL) {
  for (let rise = 0; rise < height; rise += FINE_PIXEL) {
    const share = rise / height;
    const width = Math.max(FINE_PIXEL, toFinePixel(footWidth * (1 - share)));
    ctx.fillRect(
      toFinePixel(x + lean * share * share),
      footY - rise - FINE_PIXEL,
      width,
      FINE_PIXEL,
    );
  }
  return { x: toFinePixel(x + lean), y: footY - height };
}

// A leaf from its foot (x, y) in the direction of angle (in degrees, 0 to the right, 90 down),
// length long and width wide, one fine pixel at a time. broadness 1 gives a pointed oval; less than
// 1 moves the widest part toward the foot, like a heart. A big leaf gets a vein in the lighter tone.
function drawLeaf(x, y, angle, length, width, colors, broadness = 1) {
  const directionX = Math.cos(toRadians(angle));
  const directionY = Math.sin(toRadians(angle));
  const tipX = x + directionX * length;
  const tipY = y + directionY * length;
  const left = toFinePixel(Math.min(x, tipX) - width / 2);
  const top = toFinePixel(Math.min(y, tipY) - width / 2);
  const right = Math.max(x, tipX) + width / 2;
  const bottom = Math.max(y, tipY) + width / 2;
  ctx.fillStyle = colors.plant;
  for (let pixelY = top; pixelY <= bottom; pixelY += FINE_PIXEL) {
    for (let pixelX = left; pixelX <= right; pixelX += FINE_PIXEL) {
      // The middle of the fine pixel, measured along the leaf and across it.
      const dx = pixelX + FINE_PIXEL / 2 - x;
      const dy = pixelY + FINE_PIXEL / 2 - y;
      const along = dx * directionX + dy * directionY;
      const across = Math.abs(dy * directionX - dx * directionY);
      if (along < 0 || along > length) {
        continue;
      }
      const halfWidth = (width / 2) * Math.sin(Math.PI * Math.pow(along / length, broadness));
      if (across <= halfWidth) {
        ctx.fillRect(pixelX, pixelY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
  if (length >= LEAF_LENGTH) {
    ctx.fillStyle = colors.plantLight;
    drawLine(
      x + directionX * length * 0.15,
      y + directionY * length * 0.15,
      x + directionX * length * 0.7,
      y + directionY * length * 0.7,
      FINE_PIXEL,
    );
    ctx.fillStyle = colors.plant;
  }
}

// A branch or a stem is a curve from (x0, y0) to (x1, y1) that bends toward a control point
// (cx, cy): a quadratic Bezier curve. It is thickness thick at its foot and one fine pixel at its tip.
function makeCurve(x0, y0, cx, cy, x1, y1, thickness) {
  return { x0, y0, cx, cy, x1, y1, thickness };
}

// A branch from (x0, y0) to (x1, y1) that sags down by sag steps in the middle (up when sag is less
// than 0).
function makeBranch(x0, y0, x1, y1, sag, thickness) {
  return makeCurve(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + 2 * sag, x1, y1, thickness);
}

// A branch from (x, y) in the direction of angle, length long.
function makeTwig(x, y, angle, length, sag, thickness) {
  const x1 = x + Math.cos(toRadians(angle)) * length;
  const y1 = y + Math.sin(toRadians(angle)) * length;
  return makeBranch(x, y, x1, y1, sag, thickness);
}

// The point at share (0 at the foot, 1 at the tip) along a branch.
function getBranchPoint(branch, share) {
  const rest = 1 - share;
  return {
    x: rest * rest * branch.x0 + 2 * rest * share * branch.cx + share * share * branch.x1,
    y: rest * rest * branch.y0 + 2 * rest * share * branch.cy + share * share * branch.y1,
  };
}

// The length of a branch, a bit more than the true length of the curve, so a walk along it in fine
// steps leaves no gaps.
function getBranchLength(branch) {
  const chord = Math.hypot(branch.x1 - branch.x0, branch.y1 - branch.y0);
  const toControl = Math.hypot(branch.cx - branch.x0, branch.cy - branch.y0);
  const fromControl = Math.hypot(branch.x1 - branch.cx, branch.y1 - branch.cy);
  return (chord + toControl + fromControl) / 2;
}

// The direction of a branch at share, in degrees.
function getBranchAngle(branch, share) {
  const rest = 1 - share;
  const dx = rest * (branch.cx - branch.x0) + share * (branch.x1 - branch.cx);
  const dy = rest * (branch.cy - branch.y0) + share * (branch.y1 - branch.cy);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function drawBranch(branch) {
  const length = getBranchLength(branch);
  for (let along = 0; along <= length; along += FINE_PIXEL) {
    const share = along / length;
    const point = getBranchPoint(branch, share);
    const thickness = Math.max(FINE_PIXEL, toFinePixel(branch.thickness * (1 - share)));
    const left = toFinePixel(point.x - thickness / 2);
    ctx.fillRect(left, toFinePixel(point.y - thickness / 2), thickness, thickness);
  }
}

// An angle turned toward straight down by droop (0: not at all, 1: straight down). It mixes the
// directions, not the numbers, so it works on both sides of the screen.
function getDroopingAngle(angle, droop) {
  const x = Math.cos(toRadians(angle)) * (1 - droop);
  const y = Math.sin(toRadians(angle)) * (1 - droop) + droop;
  return (Math.atan2(y, x) * 180) / Math.PI;
}

// Bare twigs that fork: each twig ends in 2 shorter ones, depth times. node numbers the twigs, so each
// fork has its own fixed spread.
function drawBareTwigs(x, y, angle, length, thickness, depth, seed, node = 1) {
  const twig = makeTwig(x, y, angle, length, 0, thickness);
  drawBranch(twig);
  if (depth === 0) {
    return;
  }
  const spread = 20 + 22 * pseudoRandom(node, seed);
  const nextThickness = Math.max(FINE_PIXEL, thickness - FINE_PIXEL);
  const nextDepth = depth - 1;
  drawBareTwigs(
    twig.x1,
    twig.y1,
    angle - spread,
    length * 0.72,
    nextThickness,
    nextDepth,
    seed,
    node * 2,
  );
  const otherAngle = angle + spread * 0.8;
  drawBareTwigs(
    twig.x1,
    twig.y1,
    otherAngle,
    length * 0.64,
    nextThickness,
    nextDepth,
    seed,
    node * 2 + 1,
  );
}

// A low, bumpy mass of leaves at the foot of a bottom corner: height high at the screen edge, and
// gone at width steps from it. It gives the corner its weight.
function drawLeafyGround(colors, side, width, height, seed) {
  ctx.fillStyle = colors.plant;
  for (let d = 0; d < width; d += FINE_PIXEL) {
    const share = d / width;
    // A new bump every 1.5 steps.
    const bump = pseudoRandom(Math.floor(d / 1.5), seed);
    const top = toFinePixel(HEIGHT - height * (1 - share) * (0.7 + 0.3 * bump));
    let x = d;
    if (side === RIGHT) {
      x = WIDTH - d - FINE_PIXEL;
    }
    ctx.fillRect(x, top, FINE_PIXEL, HEIGHT - top);
  }
}

// A clump of grass blades from fromD to toD steps in from the edge of a side. The blades near the
// edge are the tallest, up to tallest, and most lean toward the middle. Every other blade is
// footWidth wide at its foot.
function drawGrassClump(colors, side, fromD, toD, tallest, seed, footWidth = 1) {
  ctx.fillStyle = colors.plant;
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const nearShare = 1 - (d - fromD) / (toD - fromD);
    const height = toFinePixel(tallest * (0.4 + 0.6 * nearShare) * (0.7 + 0.3 * random));
    const lean = (random - 0.3) * height * 0.6 * side;
    let width = FINE_PIXEL;
    if (i % 2 === 0) {
      width = footWidth;
    }
    drawBlade(fromEdge(side, d), FOOT_Y, height, lean, width);
    d += FINE_PIXEL * (1 + Math.floor(random * 3));
    i++;
  }
}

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
    twigs.forEach(drawBranch);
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

// A fern frond: a stem that rises from the foot and arches toward the middle, with leaflets on both
// sides. reach is how far the tip leans toward the middle.
function drawFern(colors, side, d, height, reach, leafletLength) {
  ctx.fillStyle = colors.plant;
  const footX = fromEdge(side, d);
  const tipX = fromEdge(side, d + reach);
  const stem = makeCurve(footX, FOOT_Y, footX, FOOT_Y - height, tipX, FOOT_Y - height * 0.8, 1);
  drawBranch(stem);
  const length = getBranchLength(stem);
  for (let along = length * 0.2; along <= length; along += 1) {
    const share = along / length;
    const point = getBranchPoint(stem, share);
    const angle = getBranchAngle(stem, share);
    const leaflet = leafletLength * Math.sin(Math.PI * Math.min(1, 0.15 + share));
    for (const leafletAngle of [angle - 65, angle + 65]) {
      drawLeaf(point.x, point.y, leafletAngle, leaflet, 1, colors);
    }
  }
}

// A bracken frond: a stem that rises straight, then bends over toward the middle, with leaflets that
// hang down from the bent part.
function drawBracken(colors, side, d, height, reach) {
  ctx.fillStyle = colors.plant;
  const footX = fromEdge(side, d);
  const tipX = fromEdge(side, d + reach);
  const stem = makeCurve(
    footX,
    FOOT_Y,
    footX,
    FOOT_Y - height * 1.6,
    tipX,
    FOOT_Y - height * 0.8,
    1,
  );
  drawBranch(stem);
  const length = getBranchLength(stem);
  for (let along = length * 0.45; along <= length; along += 1.5) {
    const share = along / length;
    const point = getBranchPoint(stem, share);
    const leaflet = frontSize(0.5) * (1.3 - share);
    drawLeaf(point.x, point.y, toSideAngle(side, 100), leaflet, 1, colors);
  }
}

// prettier-ignore
const FIDDLEHEAD = [
  ".pp.",
  "p..p",
  "p.p.",
  ".p..",
];

// A young fern that still unrolls: a short stem with a coil at its top.
function drawFiddlehead(colors, side, d, height) {
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, 0, 1);
  let picture = FIDDLEHEAD;
  let left = tip.x - FINE_PIXEL;
  if (side === RIGHT) {
    picture = mirrorPicture(FIDDLEHEAD);
    left = tip.x - 2 * FINE_PIXEL;
  }
  drawColorPicture(picture, { p: colors.plant }, left, tip.y - 1.5, FINE_PIXEL);
}

// Lyme grass of the dunes: stiff blades, and some with a seed head under the tip.
function drawLymeGrass(colors, side, fromD, toD, tallest, seed) {
  ctx.fillStyle = colors.plant;
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const nearShare = 1 - (d - fromD) / (toD - fromD);
    const height = toFinePixel(tallest * (0.35 + 0.65 * nearShare) * (0.7 + 0.3 * random));
    const lean = (random - 0.25) * height * 0.4 * side;
    const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, lean, 1);
    if (i % 3 === 0) {
      ctx.fillRect(tip.x - FINE_PIXEL, tip.y + FINE_PIXEL, 1, frontSize(0.25));
    }
    d += FINE_PIXEL * (2 + Math.floor(random * 2));
    i++;
  }
}

// A piece of driftwood that sticks out of the sand, with a broken end.
function drawDriftwood(colors, side) {
  ctx.fillStyle = colors.plant;
  const footX = fromEdge(side, -1);
  const endX = fromEdge(side, 15);
  drawLine(footX, HEIGHT - 3, endX, HEIGHT - 8, frontSize(0.2));
  drawLine(endX, HEIGHT - 8, endX + 3 * side, HEIGHT - 11, FINE_PIXEL);
  drawLine(endX, HEIGHT - 6.5, endX + 3.5 * side, HEIGHT - 7, FINE_PIXEL);
  ctx.fillStyle = colors.plantLight;
  drawLine(footX, HEIGHT - 4, endX, HEIGHT - 9, FINE_PIXEL);
}

// A cattail: a stalk with a long brown head under its tip.
function drawCattail(colors, side, d, height, lean) {
  ctx.fillStyle = colors.plant;
  const x = fromEdge(side, d);
  drawBlade(x, FOOT_Y, height, lean);
  const headX = toFinePixel(x + lean * 0.7 - FINE_PIXEL);
  ctx.fillRect(headX, toFinePixel(FOOT_Y - height + 2), 1.5, frontSize(0.3));
}

// Long reed leaves that arch toward the middle.
function drawReedLeaves(colors, side, fromD, toD, tallest, seed) {
  ctx.fillStyle = colors.plant;
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const height = toFinePixel(tallest * (0.55 + 0.45 * random));
    const lean = (0.3 + random) * height * 0.45 * side;
    drawBlade(fromEdge(side, d), FOOT_Y, height, lean, 1);
    d += 0.5 + 1.5 * random;
    i++;
  }
}

// A low mound of snow in a bottom corner, width wide and height high at the screen edge.
function drawSnowMound(colors, side, width, height) {
  ctx.fillStyle = colors.snow;
  for (let d = 0; d < width; d += FINE_PIXEL) {
    const share = d / width;
    const top = toFinePixel(HEIGHT - height * Math.sqrt(1 - share * share));
    let x = d;
    if (side === RIGHT) {
      x = WIDTH - d - FINE_PIXEL;
    }
    ctx.fillRect(x, top, FINE_PIXEL, HEIGHT - top);
  }
}

// Dry stalks, each with a small seed head. In the snow, some heads carry snow.
function drawDryStalks(colors, side, fromD, toD, tallest, seed) {
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const nearShare = 1 - (d - fromD) / (toD - fromD);
    const height = toFinePixel(tallest * (0.45 + 0.55 * nearShare) * (0.7 + 0.3 * random));
    ctx.fillStyle = colors.plant;
    const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, (random - 0.4) * 3 * side);
    ctx.fillRect(tip.x - FINE_PIXEL, tip.y, 3 * FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(tip.x, tip.y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    if (colors.snow !== undefined && i % 2 === 0) {
      ctx.fillStyle = colors.snow;
      ctx.fillRect(tip.x - FINE_PIXEL, tip.y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    }
    d += 1 + 2 * random;
    i++;
  }
}

// A plant with a big heart-shaped leaf that hangs from a long stalk, like an elephant ear of the
// rainforest. angle is the direction of the leaf tip.
function drawBigLeafPlant(colors, side, d, height, leafLength, angle) {
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, 2 * side, 1);
  drawLeaf(tip.x, tip.y, toSideAngle(side, angle), leafLength, leafLength * 0.7, colors, 0.5);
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

// Low leaves that lie on the ground, like a plantain in a lawn.
function drawLowLeaves(colors, side, d, angles, length) {
  angles.forEach((angle) => {
    drawLeaf(fromEdge(side, d), HEIGHT, toSideAngle(side, angle), length, length * 0.55, colors);
  });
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
export const FRAME_KINDS = {
  // Spring meadow: twigs with young leaves and blossom; grass and ferns, one still unrolled.
  meadow: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: (colors) => drawLeafyBranch(colors, LEFT, TOP_LEFT_BOUGHS, SPRING_LOOK, 801),
    topRight: (colors) => drawLeafyBranch(colors, RIGHT, TOP_RIGHT_BOUGHS, SPRING_LOOK, 802),
    bottomLeft: (colors) => {
      drawLeafyGround(colors, LEFT, 56, frontSize(1), 803);
      drawGrassClump(colors, LEFT, 0, 56, GRASS_HEIGHT, 804);
      drawFern(colors, LEFT, 6, frontSize(1.3), 20, frontSize(0.35));
      drawFern(colors, LEFT, 26, frontSize(1), 15, frontSize(0.3));
      drawFiddlehead(colors, LEFT, 40, frontSize(0.6));
    },
    bottomRight: (colors) => {
      drawLeafyGround(colors, RIGHT, 40, frontSize(0.8), 805);
      drawGrassClump(colors, RIGHT, 0, 42, frontSize(1.3), 806);
      drawFern(colors, RIGHT, 4, frontSize(1.1), 15, frontSize(0.3));
    },
  },
  // The summer beach: lyme grass and a stub of driftwood.
  beach: {
    makeColors: (colors) => makeFrameColors(colors.palmLeafBack),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawLymeGrass(colors, LEFT, 0, 52, frontSize(1.4), 807);
      drawDriftwood(colors, LEFT);
    },
    bottomRight: (colors) => drawLymeGrass(colors, RIGHT, 0, 36, frontSize(1.2), 808),
  },
  // The summer lake: reeds and cattails.
  lake: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawLeafyGround(colors, LEFT, 48, frontSize(0.7), 809);
      drawReedLeaves(colors, LEFT, 0, 34, frontSize(1.5), 810);
      drawCattail(colors, LEFT, 3, TALLEST_PLANT, 1.5);
      drawCattail(colors, LEFT, 11, frontSize(1.45), 3);
      drawCattail(colors, LEFT, 20, frontSize(1.2), 2);
      drawGrassClump(colors, LEFT, 28, 56, frontSize(0.9), 811);
    },
    bottomRight: (colors) => {
      drawReedLeaves(colors, RIGHT, 0, 26, frontSize(1.4), 812);
      drawCattail(colors, RIGHT, 6, frontSize(1.5), -1.5);
      drawCattail(colors, RIGHT, 14, frontSize(1.2), -1);
    },
  },
  // The lawn of the bay, a park: grass and the low leaves of a plantain.
  lawn: {
    makeColors: (colors) => makeFrameColors(colors.grassTuft[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawLeafyGround(colors, LEFT, 40, frontSize(0.5), 834);
      drawGrassClump(colors, LEFT, 0, 50, frontSize(1), 813);
      drawLowLeaves(colors, LEFT, 24, [-35, -70, -115], frontSize(0.5));
    },
    bottomRight: (colors) => drawGrassClump(colors, RIGHT, 0, 36, frontSize(0.9), 814),
  },
  // The paved quay of the harbour: only a weed in a crack of the paving.
  paved: {
    makeColors: (colors) => makeFrameColors(colors.farBush[0]),
    topLeft: null,
    topRight: null,
    bottomLeft: (colors) => {
      drawGrassClump(colors, LEFT, 4, 10, frontSize(0.35), 815, FINE_PIXEL);
      drawLowLeaves(colors, LEFT, 8, [-30, -150], frontSize(0.25));
    },
    bottomRight: null,
  },
  // The rainforest: hanging palm fronds, and big leaves on long stalks.
  jungle: {
    makeColors: (colors) => makeFrameColors(colors.jungleTree[0]),
    topLeft: (colors) => {
      drawHangingFrond(colors, LEFT, -2, 88, 30, 832);
      drawHangingFrond(colors, LEFT, 24, 50, 46, 837);
      drawHangingFrond(colors, LEFT, 10, 70, 22, 839);
    },
    topRight: (colors) => drawHangingFrond(colors, RIGHT, -2, 44, 12, 838),
    bottomLeft: (colors) => {
      drawLeafyGround(colors, LEFT, 48, frontSize(1), 833);
      drawGrassClump(colors, LEFT, 0, 54, frontSize(1.1), 816);
      drawBigLeafPlant(colors, LEFT, 3, frontSize(1.4), frontSize(0.9), 70);
      drawBigLeafPlant(colors, LEFT, 14, frontSize(1.1), frontSize(0.8), 45);
      drawBigLeafPlant(colors, LEFT, 24, frontSize(0.9), frontSize(0.7), 75);
      drawBigLeafPlant(colors, LEFT, 32, frontSize(0.7), frontSize(0.6), 60);
    },
    bottomRight: (colors) => {
      drawGrassClump(colors, RIGHT, 0, 32, frontSize(1), 817);
      drawBigLeafPlant(colors, RIGHT, 5, frontSize(1.2), frontSize(0.75), 60);
      drawBigLeafPlant(colors, RIGHT, 16, frontSize(0.8), frontSize(0.6), 50);
    },
  },
  // Autumn hills: a branch with few leaves, bare twigs; dry grass, bracken and a bare bush.
  autumnHills: {
    makeColors: (colors) => makeFrameColors(colors.orangeLeaves[0]),
    topLeft: (colors) => drawLeafyBranch(colors, LEFT, TOP_LEFT_BOUGHS, AUTUMN_LOOK, 818),
    topRight: (colors) => {
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, -3), 3, toSideAngle(RIGHT, 20), 13, 1.5, 5, 819);
    },
    bottomLeft: (colors) => {
      drawLeafyGround(colors, LEFT, 54, frontSize(1), 820);
      drawGrassClump(colors, LEFT, 0, 56, GRASS_HEIGHT, 821);
      drawBracken(colors, LEFT, 8, frontSize(1.3), 26);
      drawBracken(colors, LEFT, 30, frontSize(1), 18);
    },
    bottomRight: (colors) => {
      drawGrassClump(colors, RIGHT, 8, 40, frontSize(1.2), 822);
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, 7), FOOT_Y, toSideAngle(RIGHT, -75), 9, 1.5, 3, 823);
    },
  },
  // The snowy winter forest: spruce boughs with snow; dry stalks out of snow mounds.
  snowyForest: {
    makeColors: (colors) => makeSnowyFrameColors(colors.pineShadow[0], colors.snow[1]),
    topLeft: (colors) => drawSpruceBough(colors, LEFT, TOP_LEFT_BOUGHS, true),
    topRight: (colors) => drawSpruceBough(colors, RIGHT, TOP_RIGHT_BOUGHS, true),
    bottomLeft: (colors) => {
      drawSnowMound(colors, LEFT, 54, frontSize(0.7));
      drawDryStalks(colors, LEFT, 1, 46, frontSize(1.5), 824);
    },
    bottomRight: (colors) => {
      drawSnowMound(colors, RIGHT, 38, frontSize(0.5));
      drawDryStalks(colors, RIGHT, 1, 32, frontSize(1.2), 825);
    },
  },
  // The park of a mild winter: bare twigs and a dark yew sprig, no snow; dry grass and a bare bush.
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
      drawLeafyGround(colors, LEFT, 50, frontSize(0.8), 827);
      drawGrassClump(colors, LEFT, 0, 54, frontSize(1.3), 828);
      drawDryStalks(colors, LEFT, 26, 48, frontSize(1.2), 829);
    },
    bottomRight: (colors) => {
      ctx.fillStyle = colors.plant;
      drawBareTwigs(fromEdge(RIGHT, 7), FOOT_Y, toSideAngle(RIGHT, -75), 9, 1.5, 3, 830);
      drawGrassClump(colors, RIGHT, 8, 38, frontSize(1), 831);
    },
  },
};
