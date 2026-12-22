// The dog of the couple, on its leash.

import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { drawLine } from "../drawing/shapes.js";
import { getStepsPerMeter } from "../drawing/sizes.js";
import { drawLimb } from "./person-figure.js";
import { WALK_Y } from "./walkers.js";

const DOG_STEP_METERS = 0.3;

// A dog on a leash, seen from the side: about 0.6 m long and 0.45 m tall at its back, with 4 legs that
// swing, a wagging tail, and a leash up to the owner's hand. x is the middle of the dog, ownerX the
// owner's feet. direction is 1 when they walk to the right.
export function drawDogOnLeash(colors, x, ownerX, walkedMeters, direction) {
  const stepsPerMeter = getStepsPerMeter(WALK_Y);
  const legLength = toFinePixel(0.25 * stepsPerMeter);
  const bodyLength = toFinePixel(0.6 * stepsPerMeter);
  const bodyHeight = toFinePixel(0.2 * stepsPerMeter);
  const headSize = toFinePixel(0.2 * stepsPerMeter);
  const bodyLeftX = toFinePixel(x - bodyLength / 2);
  const bodyRightX = bodyLeftX + bodyLength;
  const bodyTopY = WALK_Y - legLength - bodyHeight;
  const swing = Math.sin((walkedMeters / DOG_STEP_METERS) * Math.PI) * 0.5;

  // 2 pairs of legs, at the back and the front. The 2 legs of a pair swing the other way.
  [bodyLeftX + FINE_PIXEL, bodyRightX - FINE_PIXEL * 2].forEach((legX) => {
    drawLimb(legX, bodyTopY + bodyHeight, legLength - FINE_PIXEL, swing, FINE_PIXEL, colors.dark);
    drawLimb(legX, bodyTopY + bodyHeight, legLength - FINE_PIXEL, -swing, FINE_PIXEL, colors.fur);
  });
  ctx.fillStyle = colors.fur;
  ctx.fillRect(bodyLeftX, bodyTopY, bodyLength, bodyHeight);

  // The head sits up at the front, with a dark ear at the back of it and a dark nose in front.
  let headX = bodyRightX - FINE_PIXEL;
  let tailX = bodyLeftX;
  let earX = headX;
  let noseX = headX + headSize;
  if (direction < 0) {
    headX = bodyLeftX - headSize + FINE_PIXEL;
    tailX = bodyRightX - FINE_PIXEL;
    earX = headX + headSize - FINE_PIXEL;
    noseX = headX - FINE_PIXEL;
  }
  const headY = bodyTopY - headSize + FINE_PIXEL;
  ctx.fillRect(headX, headY, headSize, headSize);
  ctx.fillStyle = colors.dark;
  ctx.fillRect(earX, headY, FINE_PIXEL, 2 * FINE_PIXEL);
  ctx.fillRect(noseX, headY + headSize - 2 * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);

  // The tail goes up and back, and wags up and down.
  const wag = Math.sin(walkedMeters * 9) * 0.5;
  ctx.fillStyle = colors.fur;
  drawLine(tailX, bodyTopY, tailX - direction, bodyTopY - 1.5 + wag, FINE_PIXEL);

  // The leash, from the collar to the owner's hand, at the height of the hand.
  const collarX = headX + headSize / 2;
  const handX = ownerX - direction * FINE_PIXEL * 2;
  const handY = WALK_Y - toFinePixel(0.85 * stepsPerMeter);
  ctx.fillStyle = colors.leash;
  drawLine(collarX, headY + headSize, handX, handY, FINE_PIXEL);
}
