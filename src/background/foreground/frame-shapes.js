// The shared tools of the dark foreground frame (see foreground-frame.js): its sizes, its colors, the
// two sides of the screen, and the shapes the top and the bottom corners are made of: blades, leaves
// and branches. A shape draws in screen steps (320 x 180), with the colors it is given.

import { FINE_PIXEL, HEIGHT, WIDTH, WORLD_HEIGHT, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom, toRadians } from "../drawing/math.js";
import { drawLine } from "../drawing/shapes.js";
import { metersToSteps } from "../drawing/sizes.js";

// The frame plants are closer to the camera than the front edge of the world, so they look this many
// times bigger than a thing of the same size at the front edge (Alp allowed the front plants to look
// bigger, for the perspective).
const CLOSER_THAN_FRONT_EDGE = 1.45;

// The size in steps of a frame plant of this many meters.
export function frontSize(meters) {
  return metersToSteps(meters, WORLD_HEIGHT) * CLOSER_THAN_FRONT_EDGE;
}

// The tallest plant: 1.6 m, 22.5 steps on the screen, about 1.5 times an adult on the walk path
// (15 steps).
export const TALLEST_PLANT = frontSize(1.6);
export const LEAF_LENGTH = frontSize(0.35);
export const BRANCH_THICKNESS = frontSize(0.2);

// The plants of the bottom corners stand below the screen edge, so the edge cuts their foot.
export const FOOT_Y = HEIGHT + 1;

// The frame is near black, with a hint of the scene's color: the scene's darkest plant color mixed
// toward this. The near tone is for the leaves closest to the camera at the bottom, the light tone for the
// veins of the top leaves, and the edge light for the sky light on some blade tips and the veins of the
// near leaves. All of them stay dark: the frame is in the shade.
const FRAME_SHADOW = "#0a0d16";
const BLOSSOM = "#f0c8d8";
const SEED_FLUFF = "#e8e6dc";

export function makeFrameColors(baseColor) {
  return {
    plant: mixColors(baseColor, FRAME_SHADOW, 0.7),
    plantNear: mixColors(baseColor, FRAME_SHADOW, 0.55),
    plantLight: mixColors(baseColor, FRAME_SHADOW, 0.5),
    edgeLight: mixColors(baseColor, FRAME_SHADOW, 0.45),
    blossom: mixColors(BLOSSOM, FRAME_SHADOW, 0.55),
    fluff: mixColors(SEED_FLUFF, FRAME_SHADOW, 0.5),
  };
}

// The winter frame has snow on it: the scene's snow in the shade of the frame, and a deeper shade for
// the snow behind and under the stalks.
export function makeSnowyFrameColors(baseColor, snowColor) {
  return {
    ...makeFrameColors(baseColor),
    snow: mixColors(snowColor, FRAME_SHADOW, 0.35),
    snowShade: mixColors(snowColor, FRAME_SHADOW, 0.55),
  };
}

export const LEFT = 1;
export const RIGHT = -1;

// The x of a point d steps in from the screen edge of a side.
export function fromEdge(side, d) {
  if (side === LEFT) {
    return d;
  }
  return WIDTH - d;
}

// An angle in degrees, given for the left side (0 points to the middle of the screen, 90 down, -90
// up), turned for the side.
export function toSideAngle(side, angle) {
  if (side === LEFT) {
    return angle;
  }
  return 180 - angle;
}

// A blade of grass, a stalk or a reed. It rises from (x, footY), height tall, and its tip bends lean
// steps sideways. footWidth is its width at the foot: it narrows to one fine pixel. With a tipColor,
// its top 2 fine pixels take that color: the light of the sky on the tip. Returns the tip.
export function drawBlade(x, footY, height, lean, footWidth = FINE_PIXEL, tipColor = null) {
  const bladeColor = ctx.fillStyle;
  for (let rise = 0; rise < height; rise += FINE_PIXEL) {
    const share = rise / height;
    const width = Math.max(FINE_PIXEL, toFinePixel(footWidth * (1 - share)));
    if (tipColor !== null && rise >= height - 2 * FINE_PIXEL) {
      ctx.fillStyle = tipColor;
    }
    ctx.fillRect(
      toFinePixel(x + lean * share * share),
      footY - rise - FINE_PIXEL,
      width,
      FINE_PIXEL,
    );
  }
  ctx.fillStyle = bladeColor;
  return { x: toFinePixel(x + lean), y: footY - height };
}

// Tells if the fine pixel at along and across (in steps, measured along a leaf from its foot and
// out from its middle line) is cut out of the leaf by its edge: the notches of a toothed leaf, or the
// slits of a split leaf (like a monstera). halfWidth is the half width of the leaf there.
function isCutOut(edge, along, across, halfWidth) {
  if (edge === "toothed") {
    // Notches that point back to the foot, one every 1.25 steps.
    return across > halfWidth * 0.45 && (along + across) % 1.25 < FINE_PIXEL;
  }
  if (edge === "split") {
    // Slits from the edge in toward the middle line, one every 2 steps.
    return across > halfWidth * 0.3 && (along - across * 0.6) % 2 < FINE_PIXEL;
  }
  return false;
}

// A leaf from its foot (x, y) in the direction of angle (in degrees, 0 to the right, 90 down),
// length long and width wide, one fine pixel at a time. look holds:
// - broadness: 1 gives a pointed oval; less than 1 moves the widest part toward the foot, like a heart.
// - edge: "smooth", "toothed" or "split" (see isCutOut).
// - color: the leaf color, colors.plant when not given.
// - veins: "none", "middle" (a middle vein) or "ribbed" (a middle vein and side veins). A big leaf
//   gets a middle vein when not given.
// - veinColor: the color of the veins, colors.plantLight when not given.
export function drawLeaf(x, y, angle, length, width, colors, look = {}) {
  const {
    broadness = 1,
    edge = "smooth",
    color = colors.plant,
    veins = length >= LEAF_LENGTH ? "middle" : "none",
    veinColor = colors.plantLight,
  } = look;
  const directionX = Math.cos(toRadians(angle));
  const directionY = Math.sin(toRadians(angle));
  const tipX = x + directionX * length;
  const tipY = y + directionY * length;
  const left = toFinePixel(Math.min(x, tipX) - width / 2);
  const top = toFinePixel(Math.min(y, tipY) - width / 2);
  const right = Math.max(x, tipX) + width / 2;
  const bottom = Math.max(y, tipY) + width / 2;
  ctx.fillStyle = color;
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
      if (across <= halfWidth && !isCutOut(edge, along, across, halfWidth)) {
        ctx.fillRect(pixelX, pixelY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
  if (veins !== "none") {
    drawLeafVeins(x, y, angle, length, width, veinColor, veins === "ribbed");
  }
  ctx.fillStyle = colors.plant;
}

// The veins of a leaf, in veinColor: a middle vein, and with hasSideVeins short veins from it
// that point toward the tip, on both sides.
function drawLeafVeins(x, y, angle, length, width, veinColor, hasSideVeins) {
  const directionX = Math.cos(toRadians(angle));
  const directionY = Math.sin(toRadians(angle));
  ctx.fillStyle = veinColor;
  drawLine(
    x + directionX * length * 0.15,
    y + directionY * length * 0.15,
    x + directionX * length * 0.7,
    y + directionY * length * 0.7,
    FINE_PIXEL,
  );
  if (!hasSideVeins) {
    return;
  }
  for (let along = length * 0.25; along <= length * 0.65; along += 1.5) {
    const footX = x + directionX * along;
    const footY = y + directionY * along;
    const veinLength = width * 0.35;
    for (const veinAngle of [angle - 50, angle + 50]) {
      const endX = footX + Math.cos(toRadians(veinAngle)) * veinLength;
      const endY = footY + Math.sin(toRadians(veinAngle)) * veinLength;
      drawLine(footX, footY, endX, endY, FINE_PIXEL);
    }
  }
}

// A branch or a stem is a curve from (x0, y0) to (x1, y1) that bends toward a control point
// (cx, cy): a quadratic Bezier curve. It is thickness thick at its foot and one fine pixel at its tip.
export function makeCurve(x0, y0, cx, cy, x1, y1, thickness) {
  return { x0, y0, cx, cy, x1, y1, thickness };
}

// A branch from (x0, y0) to (x1, y1) that sags down by sag steps in the middle (up when sag is less
// than 0).
export function makeBranch(x0, y0, x1, y1, sag, thickness) {
  return makeCurve(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + 2 * sag, x1, y1, thickness);
}

// A branch from (x, y) in the direction of angle, length long.
export function makeTwig(x, y, angle, length, sag, thickness) {
  const x1 = x + Math.cos(toRadians(angle)) * length;
  const y1 = y + Math.sin(toRadians(angle)) * length;
  return makeBranch(x, y, x1, y1, sag, thickness);
}

// The point at share (0 at the foot, 1 at the tip) along a branch.
export function getBranchPoint(branch, share) {
  const rest = 1 - share;
  return {
    x: rest * rest * branch.x0 + 2 * rest * share * branch.cx + share * share * branch.x1,
    y: rest * rest * branch.y0 + 2 * rest * share * branch.cy + share * share * branch.y1,
  };
}

// The length of a branch, a bit more than the true length of the curve, so a walk along it in fine
// steps leaves no gaps.
export function getBranchLength(branch) {
  const chord = Math.hypot(branch.x1 - branch.x0, branch.y1 - branch.y0);
  const toControl = Math.hypot(branch.cx - branch.x0, branch.cy - branch.y0);
  const fromControl = Math.hypot(branch.x1 - branch.cx, branch.y1 - branch.cy);
  return (chord + toControl + fromControl) / 2;
}

// The direction of a branch at share, in degrees.
export function getBranchAngle(branch, share) {
  const rest = 1 - share;
  const dx = rest * (branch.cx - branch.x0) + share * (branch.x1 - branch.cx);
  const dy = rest * (branch.cy - branch.y0) + share * (branch.y1 - branch.cy);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

// Draws a branch from its foot to its tip. fromShare and toShare draw only a part of it, at the
// thickness of that part.
export function drawBranch(branch, fromShare = 0, toShare = 1) {
  const length = getBranchLength(branch);
  for (let along = fromShare * length; along <= toShare * length; along += FINE_PIXEL) {
    const share = along / length;
    const point = getBranchPoint(branch, share);
    const thickness = Math.max(FINE_PIXEL, toFinePixel(branch.thickness * (1 - share)));
    const left = toFinePixel(point.x - thickness / 2);
    ctx.fillRect(left, toFinePixel(point.y - thickness / 2), thickness, thickness);
  }
}

// An angle turned toward straight down by droop (0: not at all, 1: straight down). It mixes the
// directions, not the numbers, so it works on both sides of the screen.
export function getDroopingAngle(angle, droop) {
  const x = Math.cos(toRadians(angle)) * (1 - droop);
  const y = Math.sin(toRadians(angle)) * (1 - droop) + droop;
  return (Math.atan2(y, x) * 180) / Math.PI;
}

// Bare twigs that fork: each twig ends in 2 shorter ones, depth times. node numbers the twigs, so each
// fork has its own fixed spread.
export function drawBareTwigs(x, y, angle, length, thickness, depth, seed, node = 1) {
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
