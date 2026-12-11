// The plants of the bottom corners of the dark foreground frame (see foreground-plants.js): round
// clumps at the foot with gaps between their blades, the plants that stand out of them, and small
// details at 1 or 2 fine pixels: fern leaflets, seed heads, cattails, shells, stones, dry leaves and
// snow on the stalks. The near leaves take the near tone, and some blade tips the light of the sky.
// A plant is given for the left side, d steps in from the screen edge, and turned for the right side.

import { FINE_PIXEL, HEIGHT, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { pseudoRandom } from "../drawing/math.js";
import { drawColorPicture, drawLine, mirrorPicture } from "../drawing/shapes.js";
import {
  FOOT_Y,
  LEFT,
  RIGHT,
  drawBlade,
  drawBranch,
  drawLeaf,
  fromEdge,
  frontSize,
  getBranchAngle,
  getBranchLength,
  getBranchPoint,
  makeCurve,
  toSideAngle,
} from "./frame-shapes.js";

const DANDELION_LEAF = frontSize(0.25);
const CATTAIL_HEAD = frontSize(0.3);
const LYME_SEED_HEAD = frontSize(0.25);

// The x of the fine column d steps in from the screen edge of a side: it covers d to d + FINE_PIXEL
// from the edge.
function columnX(side, d) {
  if (side === LEFT) {
    return toFinePixel(d);
  }
  return toFinePixel(WIDTH - d - FINE_PIXEL);
}

// A small pixel picture that lies on the ground, its bottom row on footY, d steps in from the screen
// edge. On the right side it is turned when isTurned is true (a leaf that points to the middle). A
// picture with light from one side is not turned, so its light stays on the side of the sun.
function drawSmallPicture(picture, palette, side, d, footY, isTurned = false) {
  const width = picture[0].length * FINE_PIXEL;
  let rows = picture;
  let x = d;
  if (side === RIGHT) {
    x = WIDTH - d - width;
    if (isTurned) {
      rows = mirrorPicture(picture);
    }
  }
  drawColorPicture(rows, palette, x, footY - rows.length * FINE_PIXEL, FINE_PIXEL);
}

// A clump of leaves and blades at the foot of a bottom corner: a round, solid heart, and blades that
// fan out of it, so its top is ragged and the ground shows between the blades. clump holds d (its
// middle, in steps from the screen edge), width, height (in the middle) and leaves: the number of
// broad leaves that stick out of it, in the near tone. The heart goes down to the bottom edge of the
// screen over the whole width of the clump, so no ground shows under the frame. In a snowy frame,
// snow lies on the heart (see drawSnowOnClump).
function drawClump(colors, side, clump, seed) {
  const half = clump.width / 2;
  ctx.fillStyle = colors.plant;
  for (let dx = -half; dx < half; dx += FINE_PIXEL) {
    const top = getHeartTop(clump, dx, seed);
    ctx.fillRect(columnX(side, clump.d + dx), top, FINE_PIXEL, HEIGHT - top);
  }
  let dx = -half;
  let i = 0;
  while (dx < half) {
    const random = pseudoRandom(i, seed);
    const share = dx / half;
    const height = toFinePixel(clump.height * Math.sqrt(1 - share * share) * (0.6 + 0.4 * random));
    // The blades fan out from the middle of the clump.
    const lean = (share * 0.45 + (random - 0.5) * 0.4) * height * side;
    let tipColor = null;
    if (i % 4 === 1) {
      tipColor = colors.edgeLight;
    }
    drawBlade(fromEdge(side, clump.d + dx), FOOT_Y, height, lean, 2 * FINE_PIXEL, tipColor);
    dx += FINE_PIXEL * (1 + Math.floor(random * 2.5));
    i++;
  }
  if (colors.snow !== undefined) {
    drawSnowOnClump(colors, side, clump, seed);
  }
  for (let leaf = 0; leaf < clump.leaves; leaf++) {
    const random = pseudoRandom(500 + leaf, seed);
    const footD = clump.d + (random - 0.5) * half;
    const angle = toSideAngle(side, -35 - 110 * pseudoRandom(600 + leaf, seed));
    const length = clump.height * (0.5 + 0.25 * random);
    drawLeaf(
      fromEdge(side, footD),
      HEIGHT - clump.height * 0.2,
      angle,
      length,
      length * 0.45,
      colors,
      {
        color: colors.plantNear,
        veins: "middle",
        veinColor: colors.edgeLight,
      },
    );
  }
}

// The top of the round heart of a clump, dx steps from its middle. The heart is a bit more than half
// as high as the clump, so the ground shows only between the top parts of the blades. Its top is
// bumpy, with a new bump every step.
function getHeartTop(clump, dx, seed) {
  const half = clump.width / 2;
  const share = (dx + FINE_PIXEL / 2) / half;
  const bump = pseudoRandom(1000 + Math.floor(dx + half), seed);
  const height = clump.height * (0.45 + 0.15 * bump) * Math.sqrt(1 - share * share);
  return toFinePixel(HEIGHT - height);
}

// Snow on the heart of a clump: a bumpy layer on its top, with a line of shade under it, and the dark
// heart below it down to the screen edge. Only where the heart is at least 3 steps high, so at least 1
// dark step stays under the snow.
function drawSnowOnClump(colors, side, clump, seed) {
  const half = clump.width / 2;
  for (let dx = -half; dx < half; dx += FINE_PIXEL) {
    const top = getHeartTop(clump, dx, seed);
    const heartHeight = HEIGHT - top;
    if (heartHeight < 3) {
      continue;
    }
    // A new bump every 1.5 steps.
    const bump = pseudoRandom(2000 + Math.floor((dx + half) / 1.5), seed);
    const snowTop = top - FINE_PIXEL * Math.floor(bump * 2);
    const depth = Math.min(toFinePixel(heartHeight / 2), 1);
    const x = columnX(side, clump.d + dx);
    ctx.fillStyle = colors.snow;
    ctx.fillRect(x, snowTop, FINE_PIXEL, top - snowTop + depth);
    ctx.fillStyle = colors.snowShade;
    ctx.fillRect(x, top + depth, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.fillStyle = colors.plant;
}

export function drawClumps(colors, side, clumps, seed) {
  clumps.forEach((clump, i) => drawClump(colors, side, clump, seed + 100 * i));
}

// Tall grass blades from fromD to toD steps in from the edge of a side. The blades near the edge are
// the tallest, up to tallest, and most lean toward the middle. Every other blade is footWidth wide at
// its foot, and every third one gets the light of the sky on its tip.
export function drawGrassClump(colors, side, fromD, toD, tallest, seed, footWidth = 1) {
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
    let tipColor = null;
    if (i % 3 === 2) {
      tipColor = colors.edgeLight;
    }
    drawBlade(fromEdge(side, d), FOOT_Y, height, lean, width, tipColor);
    d += FINE_PIXEL * (1 + Math.floor(random * 3));
    i++;
  }
}

// A blade of dry grass that broke and hangs over: it rises height tall, then its top part hangs
// down toward the middle.
export function drawBrokenBlade(colors, side, d, height) {
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, side, FINE_PIXEL * 2);
  drawLine(tip.x, tip.y, tip.x + 2.5 * side, tip.y + 2.5, FINE_PIXEL);
  drawLine(tip.x + 2.5 * side, tip.y + 2.5, tip.x + 3 * side, tip.y + 4.5, FINE_PIXEL);
}

// A fern frond: a stem that rises from the foot and arches toward the middle, with leaflets on both
// sides, one side a bit ahead of the other, shorter toward the tip, and a small curl at the tip.
// color is the tone of the frond. A frond in the near tone gets a light middle line on its stem.
export function drawFern(colors, side, d, height, reach, leafletLength, color) {
  const footX = fromEdge(side, d);
  const tipX = fromEdge(side, d + reach);
  const stem = makeCurve(footX, FOOT_Y, footX, FOOT_Y - height, tipX, FOOT_Y - height * 0.8, 1);
  ctx.fillStyle = color;
  drawBranch(stem);
  const length = getBranchLength(stem);
  let i = 0;
  for (let along = length * 0.2; along <= length * 0.96; along += 1) {
    const share = along / length;
    const point = getBranchPoint(stem, share);
    const angle = getBranchAngle(stem, share);
    const leaflet = leafletLength * Math.sin(Math.PI * Math.min(1, 0.15 + share));
    let leafletAngle = angle - 55;
    if (i % 2 === 1) {
      leafletAngle = angle + 55;
    }
    drawLeaf(point.x, point.y, leafletAngle, leaflet, 1, colors, { color });
    i++;
  }
  ctx.fillStyle = color;
  ctx.fillRect(toFinePixel(stem.x1 + side * FINE_PIXEL), toFinePixel(stem.y1 + 0.5), 0.5, 0.5);
  if (color === colors.plantNear) {
    ctx.fillStyle = colors.edgeLight;
    drawBranch({ ...stem, thickness: FINE_PIXEL }, 0.35, 0.85);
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
export function drawFiddlehead(colors, side, d, height) {
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, 0, 1);
  let picture = FIDDLEHEAD;
  let left = tip.x - FINE_PIXEL;
  if (side === RIGHT) {
    picture = mirrorPicture(FIDDLEHEAD);
    left = tip.x - 2 * FINE_PIXEL;
  }
  drawColorPicture(picture, { p: colors.plantNear }, left, tip.y - 1.5, FINE_PIXEL);
}

// prettier-ignore
const SEED_HEAD = [
  ".f.f.",
  "f.f.f",
  ".flf.",
  "f.f.f",
  ".f.f.",
];

// A dandelion: a rosette of toothed leaves on the ground, and a stalk with a round seed head.
export function drawDandelion(colors, side, d, stalkHeight) {
  const x = fromEdge(side, d);
  [-15, -55, -125, -165].forEach((angle, i) => {
    const length = DANDELION_LEAF * (1 - 0.2 * (i % 2));
    drawLeaf(x, HEIGHT - 0.5, toSideAngle(side, angle), length, length * 0.45, colors, {
      color: colors.plantNear,
      edge: "toothed",
    });
  });
  if (stalkHeight === 0) {
    return;
  }
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(x, FOOT_Y, stalkHeight, side);
  const palette = { f: colors.fluff, l: colors.edgeLight };
  drawColorPicture(SEED_HEAD, palette, tip.x - 1, tip.y - 2, FINE_PIXEL);
}

// A bracken frond: a stem that rises straight, then bends over toward the middle, with lobed
// leaflets that hang down from the bent part.
export function drawBracken(colors, side, d, height, reach) {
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
    drawLeaf(point.x, point.y, toSideAngle(side, 100), leaflet, 1.5, colors, {
      color: colors.plantNear,
      edge: "toothed",
    });
  }
  ctx.fillStyle = colors.edgeLight;
  drawBranch({ ...stem, thickness: FINE_PIXEL }, 0.5, 0.9);
}

// Lyme grass of the dunes: stiff blades, and some with a seed head like an ear of wheat under the
// tip: grains to the left and the right of the stalk in turn.
export function drawLymeGrass(colors, side, fromD, toD, tallest, seed) {
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const nearShare = 1 - (d - fromD) / (toD - fromD);
    const height = toFinePixel(tallest * (0.35 + 0.65 * nearShare) * (0.7 + 0.3 * random));
    const lean = (random - 0.25) * height * 0.4 * side;
    ctx.fillStyle = colors.plant;
    let tipColor = null;
    if (i % 3 === 1) {
      tipColor = colors.edgeLight;
    }
    const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, lean, 1, tipColor);
    if (i % 3 === 0) {
      ctx.fillStyle = colors.plantNear;
      for (let row = 0; row < LYME_SEED_HEAD; row += FINE_PIXEL) {
        let grainX = tip.x - FINE_PIXEL;
        if (Math.round(row / FINE_PIXEL) % 2 === 1) {
          grainX = tip.x + FINE_PIXEL;
        }
        ctx.fillRect(grainX, tip.y + FINE_PIXEL + row, FINE_PIXEL, FINE_PIXEL);
      }
    }
    d += FINE_PIXEL * (2 + Math.floor(random * 2));
    i++;
  }
}

// A piece of driftwood that sticks out of the sand, with a broken end, the grain of the wood and a
// knot.
export function drawDriftwood(colors, side) {
  ctx.fillStyle = colors.plant;
  const footX = fromEdge(side, -1);
  const endX = fromEdge(side, 15);
  drawLine(footX, HEIGHT - 3, endX, HEIGHT - 8, frontSize(0.2));
  drawLine(endX, HEIGHT - 8, endX + 3 * side, HEIGHT - 11, FINE_PIXEL);
  drawLine(endX, HEIGHT - 6.5, endX + 3.5 * side, HEIGHT - 7, FINE_PIXEL);
  ctx.fillStyle = colors.edgeLight;
  drawLine(footX, HEIGHT - 4, endX, HEIGHT - 9, FINE_PIXEL);
  ctx.fillStyle = colors.plantNear;
  drawLine(fromEdge(side, 2), HEIGHT - 3, fromEdge(side, 11), HEIGHT - 6, FINE_PIXEL);
  ctx.fillRect(toFinePixel(fromEdge(side, 7)), HEIGHT - 6, 1, FINE_PIXEL);
}

// prettier-ignore
const SHELL = [
  ".nln.",
  "nlnln",
  "lnlnl",
  ".nnn.",
  "..n..",
];

// prettier-ignore
const PEBBLE = [
  ".lln.",
  "nnnnp",
];

// prettier-ignore
const SMALL_PEBBLE = [
  ".l.",
  "nnp",
];

// A shell and a few pebbles on the sand at the foot of a corner, from d steps in.
export function drawShellAndPebbles(colors, side, d) {
  const palette = { n: colors.plantNear, l: colors.edgeLight, p: colors.plant };
  drawSmallPicture(SHELL, palette, side, d, HEIGHT - 0.5);
  drawSmallPicture(PEBBLE, palette, side, d + 4, HEIGHT);
  drawSmallPicture(SMALL_PEBBLE, palette, side, d - 2.5, HEIGHT);
}

// A cattail: a stalk with a long brown head under its tip, lit on one side, and the thin spike of the
// stalk above it.
export function drawCattail(colors, side, d, height, lean) {
  ctx.fillStyle = colors.plant;
  const x = fromEdge(side, d);
  drawBlade(x, FOOT_Y, height, lean);
  const headX = toFinePixel(x + lean * 0.7 - FINE_PIXEL);
  const headTop = toFinePixel(FOOT_Y - height + 2);
  ctx.fillStyle = colors.plantNear;
  ctx.fillRect(headX + FINE_PIXEL, headTop, FINE_PIXEL, CATTAIL_HEAD);
  ctx.fillRect(headX + 2 * FINE_PIXEL, headTop + FINE_PIXEL, FINE_PIXEL, CATTAIL_HEAD - 1);
  ctx.fillStyle = colors.edgeLight;
  ctx.fillRect(headX, headTop + FINE_PIXEL, FINE_PIXEL, CATTAIL_HEAD - 1);
}

// Long reed leaves that arch toward the middle.
export function drawReedLeaves(colors, side, fromD, toD, tallest, seed) {
  ctx.fillStyle = colors.plant;
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const height = toFinePixel(tallest * (0.55 + 0.45 * random));
    const lean = (0.3 + random) * height * 0.45 * side;
    let tipColor = null;
    if (i % 4 === 2) {
      tipColor = colors.edgeLight;
    }
    drawBlade(fromEdge(side, d), FOOT_Y, height, lean, 1, tipColor);
    d += 0.5 + 1.5 * random;
    i++;
  }
}

// A plant with a big heart-shaped leaf that hangs from a long stalk, like an elephant ear of the
// rainforest. angle is the direction of the leaf tip. look is for drawLeaf: the near plants take the
// near tone, and one leaf is split like a monstera.
export function drawBigLeafPlant(colors, side, d, height, leafLength, angle, look = {}) {
  ctx.fillStyle = colors.plant;
  const tip = drawBlade(fromEdge(side, d), FOOT_Y, height, 2 * side, 1);
  drawLeaf(tip.x, tip.y, toSideAngle(side, angle), leafLength, leafLength * 0.7, colors, {
    broadness: 0.5,
    veins: "ribbed",
    veinColor: colors.edgeLight,
    ...look,
  });
}

// Low leaves that lie on the ground, like a plantain in a lawn, with their ribs.
export function drawLowLeaves(colors, side, d, angles, length) {
  angles.forEach((angle) => {
    drawLeaf(fromEdge(side, d), HEIGHT, toSideAngle(side, angle), length, length * 0.55, colors, {
      color: colors.plantNear,
      veins: "ribbed",
      veinColor: colors.edgeLight,
    });
  });
}

// prettier-ignore
const DRY_LEAF = [
  ".ll..",
  "lnll.",
  ".lllp",
];

// prettier-ignore
const CURLED_LEAF = [
  "..l.",
  ".lnl",
  "lnn.",
  "p...",
];

// Fallen dry leaves on the ground and on the clumps: at each place, d steps in from the edge and
// rise steps over the screen edge.
export function drawDryLeaves(colors, side, places) {
  const palette = { n: colors.plantNear, l: colors.edgeLight, p: colors.plant };
  places.forEach((place, i) => {
    let picture = DRY_LEAF;
    if (i % 2 === 1) {
      picture = CURLED_LEAF;
    }
    drawSmallPicture(picture, palette, side, place.d, HEIGHT - place.rise, true);
  });
}

// prettier-ignore
const STONE = [
  "...lll...",
  ".llnnnn..",
  "lnnnnnnnp",
  "nnnnnnnpp",
  "nnnnnnppp",
];

// prettier-ignore
const PINE_CONE = [
  "..lnln",
  ".nlnln",
  "pnnnn.",
];

// A stone in the forest floor, lit from the top left, with a pine cone at its foot.
export function drawStoneWithCone(colors, side, d) {
  const palette = { n: colors.plantNear, l: colors.edgeLight, p: colors.plant };
  drawSmallPicture(STONE, palette, side, d, HEIGHT);
  drawSmallPicture(PINE_CONE, palette, side, d + 4, HEIGHT - 0.5, true);
}

// prettier-ignore
const SNOWY_UMBEL = [
  ".sss.",
  "spppp",
  ".p.p.",
  "..p..",
];

// Dry stalks, each with a seed head: a small knob, or every third one a flat umbel. In the snow, the
// heads carry snow.
export function drawDryStalks(colors, side, fromD, toD, tallest, seed) {
  const hasSnow = colors.snow !== undefined;
  let d = fromD;
  let i = 0;
  while (d < toD) {
    const random = pseudoRandom(i, seed);
    const nearShare = 1 - (d - fromD) / (toD - fromD);
    const height = toFinePixel(tallest * (0.45 + 0.55 * nearShare) * (0.7 + 0.3 * random));
    ctx.fillStyle = colors.plant;
    const x = fromEdge(side, d);
    const tip = drawBlade(x, FOOT_Y, height, (random - 0.4) * 3 * side);
    if (i % 3 === 1) {
      let snow = colors.plantNear;
      if (hasSnow) {
        snow = colors.snow;
      }
      const palette = { s: snow, p: colors.plantNear };
      drawColorPicture(SNOWY_UMBEL, palette, tip.x - 1, tip.y - 1.5, FINE_PIXEL);
    } else {
      ctx.fillRect(tip.x - FINE_PIXEL, tip.y, 3 * FINE_PIXEL, FINE_PIXEL);
      ctx.fillRect(tip.x, tip.y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
      if (hasSnow) {
        ctx.fillStyle = colors.snow;
        ctx.fillRect(tip.x - FINE_PIXEL, tip.y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
        ctx.fillRect(tip.x, tip.y - 2 * FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
      }
    }
    d += 1 + 2 * random;
    i++;
  }
}

// prettier-ignore
const SPRUCE_SEEDLING = [
  "...s...",
  "..sps..",
  "..ppp..",
  ".sssss.",
  ".ppppp.",
  "sssssss",
  "ppppppp",
  "...p...",
];

// A small spruce in the snow, its tiers with snow on top, d steps in from the edge.
export function drawSpruceSeedling(colors, side, d, footY) {
  const palette = { s: colors.snow, p: colors.plant };
  drawSmallPicture(SPRUCE_SEEDLING, palette, side, d, footY);
}
