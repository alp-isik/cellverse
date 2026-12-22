// One person, seen from the side as it walks, or from behind as it sits on the bench: the limbs, the
// clothes, the hair, the hats, the umbrella and the breath. people.js says who walks and in what colors.

import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { drawLine } from "../drawing/shapes.js";
import { getStepsPerMeter, metersToSteps } from "../drawing/sizes.js";
import { BENCH_GROUND_Y } from "../land/bench.js";

// How tall a person is, in meters.
export const ADULT_METERS = 1.75;
const KID_METERS = 1.2;

// Sitting, the shoulders are about this high above the ground, and from behind they are this wide.
const SEATED_SHOULDER_METERS = 1.1;
const SHOULDER_METERS = 0.45;
// How far a person gets with one step, in meters. The legs swing once for each step.
const ADULT_STEP_METERS = 0.7;
const KID_STEP_METERS = 0.5;
// The head is this share of the height. A kid's head is bigger next to its body.
const ADULT_HEAD_SHARE = 0.14;
const KID_HEAD_SHARE = 0.19;
// How far the legs and arms swing to each side, as an angle.
const LEG_SWING = 0.4;
const ARM_SWING = 0.5;
// With the hands in the pockets, the arm hangs this share of its length, to the hip.
const POCKET_ARM_SHARE = 0.7;
// The breath shows for this first share of each breath.
const BREATH_SHOW_SHARE = 0.4;

// A straight arm or leg from (fromX, fromY), at an angle from straight down. A positive angle points
// to the right. Returns the end, where the hand or the foot is.
export function drawLimb(fromX, fromY, length, angle, thickness, color) {
  const toX = fromX + Math.sin(angle) * length;
  const toY = fromY + Math.cos(angle) * length;
  ctx.fillStyle = color;
  drawLine(fromX, fromY, toX, toY, thickness);
  return { x: toFinePixel(toX), y: toFinePixel(toY) };
}

// An adult who sits on the bench, seen from behind, facing the view: the back of the head and the
// shoulders show above the backrest. The rest is behind the bench. x is the middle of the person.
export function drawSeatedPerson(person, colors, shape, x) {
  const headSize = metersToSteps(ADULT_METERS * ADULT_HEAD_SHARE, BENCH_GROUND_Y);
  const shoulderWidth = metersToSteps(SHOULDER_METERS, BENCH_GROUND_Y);
  const shoulderY = BENCH_GROUND_Y - metersToSteps(SEATED_SHOULDER_METERS, BENCH_GROUND_Y);
  const centerX = toFinePixel(x);
  const leftX = centerX - toFinePixel(headSize / 2);
  const topY = shoulderY - headSize;

  // The back, from the shoulders down behind the backrest.
  ctx.fillStyle = shape.isBareTop ? colors.skin : colors.top;
  ctx.fillRect(
    centerX - toFinePixel(shoulderWidth / 2),
    shoulderY,
    shoulderWidth,
    BENCH_GROUND_Y - shoulderY,
  );
  if (shape.hasScarf) {
    ctx.fillStyle = colors.knit;
    ctx.fillRect(leftX, shoulderY, headSize, FINE_PIXEL);
  }
  // The back of the head: hair, or a knit hat over the top half. A bun sits on top, a sun hat's brim
  // sticks out on both sides.
  ctx.fillStyle = colors.hair;
  ctx.fillRect(leftX, topY - FINE_PIXEL, headSize, headSize + FINE_PIXEL);
  if (shape.hat === "knit") {
    ctx.fillStyle = colors.knit;
    ctx.fillRect(
      leftX - FINE_PIXEL,
      topY - FINE_PIXEL,
      headSize + 2 * FINE_PIXEL,
      toFinePixel(headSize / 2) + FINE_PIXEL,
    );
  } else if (shape.hat === "sun") {
    drawSunHat(colors, leftX, topY, headSize);
  } else if (person.hairStyle === "bun") {
    ctx.fillRect(centerX - FINE_PIXEL, topY - 2 * FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// Draws one person, with the feet at (footX, footY). direction is 1 when it walks to the right.
// Back parts first (the far arm and leg), then the body and head, then the near arm and leg.
export function drawPerson(person, walk, colors, look, footX, footY, walkedMeters, direction) {
  const stepsPerMeter = getStepsPerMeter(footY);
  let height = ADULT_METERS * stepsPerMeter;
  let stepMeters = ADULT_STEP_METERS;
  let headShare = ADULT_HEAD_SHARE;
  if (person.isKid) {
    height = KID_METERS * stepsPerMeter;
    stepMeters = KID_STEP_METERS;
    headShare = KID_HEAD_SHARE;
  }
  stepMeters *= walk.stride;
  const headSize = toFinePixel(height * headShare);
  const bodyLength = toFinePixel(height * 0.32);
  const bodyWidth = toFinePixel(height * 0.17);
  const legLength = height - headSize - bodyLength;
  const armLength = height * 0.38;

  // The legs swing once for each step. The hips go up and down a little, so the feet stay on the ground.
  let legAngle = Math.sin((walkedMeters / stepMeters) * Math.PI) * LEG_SWING;
  if (look.isStanding) {
    legAngle = 0;
  }
  const armAngle = -legAngle * (ARM_SWING / LEG_SWING) * walk.armSwing;
  const hipX = toFinePixel(footX);
  const hipY = toFinePixel(footY - legLength * Math.cos(legAngle));
  const bodyTopY = hipY - bodyLength;
  const shoulderY = bodyTopY + FINE_PIXEL;

  // A kid that hops is 1 fine pixel up, feet and all, while its legs pass each other.
  ctx.save();
  if (walk.hops && Math.abs(legAngle) < LEG_SWING * 0.5) {
    ctx.translate(0, -FINE_PIXEL);
  }

  // The bag is in the near hand, or in the back hand when the near hand holds an umbrella.
  const shape = look.shape;
  const backHandHasBag = walk.hasBag && look.hasUmbrella;
  // Each limb: how much the clothes cover, the cloth and bare colors, and the color of the hand or the
  // foot (a mitten in winter, a shoe or a bare foot).
  const handColor = shape.hasMittens ? colors.knit : null;
  const footColor = shape.isBarefoot ? null : colors.shoes;
  const backArm = {
    coverShare: shape.sleeveShare,
    cloth: colors.sleeve,
    bare: colors.backSkin,
    end: handColor ?? colors.backSkin,
  };
  const nearArm = {
    coverShare: shape.sleeveShare,
    cloth: colors.sleeve,
    bare: colors.bareArm,
    end: handColor ?? colors.skin,
  };
  const backLeg = {
    coverShare: shape.legShare,
    cloth: colors.backLeg,
    bare: colors.backSkin,
    end: footColor ?? colors.backSkin,
  };
  const nearLeg = {
    coverShare: shape.legShare,
    cloth: colors.legs,
    bare: colors.skin,
    end: footColor ?? colors.skin,
  };
  drawArmForWalk(
    backArm,
    walk,
    hipX,
    shoulderY,
    armLength,
    -armAngle * direction,
    backHandHasBag ? colors.bag : null,
    stepsPerMeter,
  );
  drawLeg(backLeg, hipX, hipY, footY, legLength, -legAngle * direction, direction);
  drawLeg(nearLeg, hipX, hipY, footY, legLength, legAngle * direction, direction);
  if (colors.skirt !== undefined) {
    drawSkirt(colors.skirt, hipX, hipY, height, bodyWidth, Math.abs(legAngle));
  }

  // The body. A jacket or a coat goes down over the hips. Swim trunks leave the top bare, with the
  // waistband at the hips.
  const bodyBottomY = hipY + toFinePixel(height * shape.belowHips);
  const bodyLeftX = hipX - toFinePixel(bodyWidth / 2);
  ctx.fillStyle = colors.top;
  if (shape.isBareTop) {
    ctx.fillStyle = colors.skin;
  }
  ctx.fillRect(bodyLeftX, bodyTopY, bodyWidth, bodyBottomY - bodyTopY);
  if (shape.isBareTop) {
    ctx.fillStyle = colors.legs;
    ctx.fillRect(bodyLeftX, hipY - FINE_PIXEL, bodyWidth, FINE_PIXEL);
  }
  if (shape.hasScarf) {
    drawScarf(colors.knit, bodyLeftX, bodyTopY, bodyWidth, direction);
  }

  drawHead(colors, shape.hat, person.hairStyle, hipX, bodyTopY, headSize, direction);
  if (look.breathShare !== null && look.breathShare < BREATH_SHOW_SHARE) {
    drawBreath(
      hipX + direction * (headSize / 2),
      bodyTopY - headSize / 2,
      look.breathShare / BREATH_SHOW_SHARE,
      direction,
    );
  }

  if (look.hasUmbrella) {
    drawUmbrella(colors, hipX + direction * FINE_PIXEL * 2, bodyTopY - headSize, stepsPerMeter);
  } else {
    drawArmForWalk(
      nearArm,
      walk,
      hipX,
      shoulderY,
      armLength,
      armAngle * direction,
      walk.hasBag ? colors.bag : null,
      stepsPerMeter,
    );
  }
  ctx.restore();
}

// An arm or a leg (see drawPerson): bare, with the part from the shoulder or the hip covered by the
// clothes. Returns the end, where the hand or the foot is.
function drawCoveredLimb(limb, fromX, fromY, length, angle, thickness) {
  const end = drawLimb(fromX, fromY, length, angle, thickness, limb.bare);
  if (limb.coverShare > 0) {
    drawLimb(fromX, fromY, length * Math.min(1, limb.coverShare), angle, thickness, limb.cloth);
  }
  return end;
}

// An arm, with a hand at its end. Returns where the hand is.
function drawArm(arm, shoulderX, shoulderY, length, angle) {
  const hand = drawCoveredLimb(arm, shoulderX, shoulderY, length - FINE_PIXEL, angle, FINE_PIXEL);
  ctx.fillStyle = arm.end;
  ctx.fillRect(hand.x, hand.y + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  return hand;
}

// An arm for the way a person walks. With the hands in the pockets, the arm hangs still and ends
// at the hip, with no hand to see. bagColor puts a bag in this hand, or is null for none.
function drawArmForWalk(arm, walk, shoulderX, shoulderY, length, angle, bagColor, stepsPerMeter) {
  if (walk.handsInPockets) {
    // The sleeve covers the same length of the arm as when it swings.
    const pocketArm = { ...arm, coverShare: arm.coverShare / POCKET_ARM_SHARE };
    drawCoveredLimb(pocketArm, shoulderX, shoulderY, length * POCKET_ARM_SHARE, 0, FINE_PIXEL);
    return;
  }
  const hand = drawArm(arm, shoulderX, shoulderY, length, angle);
  if (bagColor !== null) {
    drawBag(bagColor, hand, stepsPerMeter);
  }
}

// A shopping bag that hangs from the hand: about 0.35 m wide and 0.3 m tall.
function drawBag(color, hand, stepsPerMeter) {
  const width = toFinePixel(0.35 * stepsPerMeter);
  const height = toFinePixel(0.3 * stepsPerMeter);
  ctx.fillStyle = color;
  ctx.fillRect(hand.x - toFinePixel(width / 2), hand.y + 2 * FINE_PIXEL, width, height);
}

// A leg: 1 step thick, with a shoe that points the way the person walks, or a bare foot.
function drawLeg(leg, hipX, hipY, footY, length, angle, direction) {
  // The leg is 1 step thick, and drawLine draws each point to the right and down from it.
  const legX = hipX - FINE_PIXEL;
  const foot = drawCoveredLimb(leg, legX, hipY, length - 1, angle, 1);
  ctx.fillStyle = leg.end;
  ctx.fillRect(
    foot.x + Math.min(0, direction) * FINE_PIXEL,
    footY - FINE_PIXEL,
    1 + FINE_PIXEL,
    FINE_PIXEL,
  );
}

// A scarf: a row around the neck, and its end hanging 3 fine pixels down the front of the chest.
function drawScarf(color, bodyLeftX, bodyTopY, bodyWidth, direction) {
  ctx.fillStyle = color;
  ctx.fillRect(bodyLeftX, bodyTopY, bodyWidth, FINE_PIXEL);
  let endX = bodyLeftX + FINE_PIXEL;
  if (direction > 0) {
    endX = bodyLeftX + bodyWidth - 2 * FINE_PIXEL;
  }
  ctx.fillRect(endX, bodyTopY + FINE_PIXEL, FINE_PIXEL, 3 * FINE_PIXEL);
}

// A skirt from the hips down to about the knees, a bit wider at the hem. It swings a little wider as
// the legs open in a step. legOpening is how far the legs are apart, as an angle.
function drawSkirt(color, hipX, hipY, height, bodyWidth, legOpening) {
  const length = toFinePixel(height * 0.2);
  const hemHalfWidth = toFinePixel(bodyWidth / 2 + FINE_PIXEL + legOpening * 2);
  const topHalfWidth = toFinePixel(bodyWidth / 2);
  ctx.fillStyle = color;
  const rowCount = Math.round(length / FINE_PIXEL);
  for (let row = 0; row < rowCount; row++) {
    const halfWidth = toFinePixel(
      topHalfWidth + ((hemHalfWidth - topHalfWidth) * row) / Math.max(1, rowCount - 1),
    );
    ctx.fillRect(hipX - halfWidth, hipY - FINE_PIXEL + row * FINE_PIXEL, 2 * halfWidth, FINE_PIXEL);
  }
}

// The hair beyond a short cut: long hair down the back to the shoulders, a ponytail that hangs
// behind the head, or a bun on the back of the head. A hat covers a bun.
function drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction) {
  // The back of the head is on the left when the person walks to the right.
  let backX = leftX;
  let outsideX = leftX - FINE_PIXEL;
  if (direction < 0) {
    backX = leftX + size - FINE_PIXEL;
    outsideX = leftX + size;
  }
  ctx.fillStyle = colors.hair;
  if (hairStyle === "long") {
    ctx.fillRect(backX, topY, FINE_PIXEL, size + 1);
    ctx.fillRect(backX - direction * FINE_PIXEL, topY + FINE_PIXEL, FINE_PIXEL, size + FINE_PIXEL);
  } else if (hairStyle === "ponytail") {
    ctx.fillRect(outsideX, topY + FINE_PIXEL, FINE_PIXEL, size);
  } else if (hairStyle === "bun" && hat === null) {
    ctx.fillRect(outsideX, topY - FINE_PIXEL, FINE_PIXEL * 2, FINE_PIXEL * 2);
  }
}

// The head: a square of skin, with hair on top and at the back. hat is "knit" for a winter hat that
// covers the hair and the ears, "sun" for a straw hat (a crown of 2 fine pixels with a band, and a brim
// 2 fine pixels wider on each side, about 0.45 m), or null. hairStyle adds long hair, a ponytail or a
// bun (see drawHairStyle).
function drawHead(colors, hat, hairStyle, centerX, bottomY, size, direction) {
  const leftX = centerX - toFinePixel(size / 2);
  const topY = bottomY - size;
  ctx.fillStyle = colors.skin;
  ctx.fillRect(leftX, topY, size, size);

  let backX = leftX;
  if (direction < 0) {
    backX = leftX + size - FINE_PIXEL;
  }
  if (hat === "knit") {
    drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction);
    ctx.fillStyle = colors.knit;
    ctx.fillRect(leftX - FINE_PIXEL, topY - FINE_PIXEL, size + 2 * FINE_PIXEL, 2 * FINE_PIXEL);
    ctx.fillRect(backX, topY, FINE_PIXEL, size - FINE_PIXEL);
    return;
  }
  ctx.fillStyle = colors.hair;
  ctx.fillRect(leftX, topY - FINE_PIXEL, size, 2 * FINE_PIXEL);
  ctx.fillRect(backX, topY, FINE_PIXEL, size - FINE_PIXEL);
  drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction);
  if (hat === "sun") {
    drawSunHat(colors, leftX, topY, size);
  }
}

// A straw hat on a head of this size at (leftX, topY): a crown of 2 fine pixels with a band, and a
// brim 2 fine pixels wider on each side.
function drawSunHat(colors, leftX, topY, size) {
  ctx.fillStyle = colors.straw;
  ctx.fillRect(leftX, topY - 2 * FINE_PIXEL, size, FINE_PIXEL);
  ctx.fillRect(leftX - 2 * FINE_PIXEL, topY, size + 4 * FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.hatBand;
  ctx.fillRect(leftX, topY - FINE_PIXEL, size, FINE_PIXEL);
}

// An umbrella over the head: a dome about 1 m wide, with a darker rim and a thin handle down to the hand.
// The hair and the hat reach 1 fine pixel above the head, and the rim is 1 fine pixel above them.
function drawUmbrella(colors, handleX, headTopY, stepsPerMeter) {
  const halfWidth = toFinePixel(0.5 * stepsPerMeter);
  const domeHeight = toFinePixel(0.22 * stepsPerMeter);
  const rimY = headTopY - FINE_PIXEL * 3;
  ctx.fillStyle = colors.umbrella;
  for (let dy = 0; dy < domeHeight; dy += FINE_PIXEL) {
    const share = 1 - dy / domeHeight;
    const rowHalfWidth = toFinePixel(halfWidth * Math.sqrt(1 - share * share * 0.8));
    ctx.fillRect(handleX - rowHalfWidth, rimY - domeHeight + dy, rowHalfWidth * 2, FINE_PIXEL);
  }
  ctx.fillStyle = colors.umbrellaShade;
  ctx.fillRect(handleX - halfWidth, rimY, halfWidth * 2, FINE_PIXEL);
  ctx.fillRect(handleX, rimY, FINE_PIXEL, headTopY + toFinePixel(0.75 * stepsPerMeter) - rimY);
}

// A small white cloud of breath in front of the mouth. share goes from 0 (just out) to 1 (gone): the
// cloud drifts forward and up, grows a little and fades.
function drawBreath(mouthX, mouthY, share, direction) {
  const x = toFinePixel(mouthX + direction * (FINE_PIXEL + share * 1.5));
  const y = toFinePixel(mouthY - share);
  const size = FINE_PIXEL + toFinePixel(share * 1.5);
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.6 * (1 - share);
  ctx.fillRect(x, y, size, size);
  ctx.globalAlpha = 1;
}
