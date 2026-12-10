// The 2 beach towels on the summer sand, with a striped umbrella between them that folds at night, in
// rain or snow and in a storm.

import { FINE_PIXEL, ctx, toFinePixel } from "../../drawing/canvas.js";
import { drawNothing, makeModel } from "../../drawing/models.js";
import { isNight } from "../../sky/sky-colors.js";
import { isTooStormyToBeOut } from "../../weather/wind.js";
import { getWeatherLook } from "../../weather/weather.js";
import { metersToSteps } from "../../drawing/sizes.js";

// 2 beach towels and a beach umbrella on the dry sand, right of the middle and behind the boardwalk.
// Real sizes (see sizes.js): a towel is 1.8 x 0.9 m, the umbrella 2.1 m tall and 1.8 m wide.
// The towels point out to the sea, one on each side of the umbrella. x is the left side of the left
// towel, and groundY the near end of both.
const TOWEL = { x: 228, groundY: 168 };

// The stripes of each towel, as names of colors, in order from the far end to the near end.
const LEFT_TOWEL_STRIPES = ["towelBlue", "towelWhite", "towelYellow", "towelWhite"];

const RIGHT_TOWEL_STRIPES = ["towelTeal", "towelWhite", "towelCoral", "towelWhite"];

// The room between the 2 towels, where the umbrella pole stands, in grid steps.
const TOWEL_GAP = 4;

// We look down from a hill, so a length that goes away from us looks shorter. The real share is about
// 0.45. The towels use a bit more, so they look longer than wide, like a towel, not like a box.
const TOWEL_DEPTH_SHARE = 0.65;

export function makeBeachTowelModel() {
  const width = metersToSteps(0.9, TOWEL.groundY);
  const length = metersToSteps(1.8 * TOWEL_DEPTH_SHARE, TOWEL.groundY);
  const umbrellaHeight = metersToSteps(2.1, TOWEL.groundY);
  const umbrellaHalfWidth = metersToSteps(0.9, TOWEL.groundY);
  const rightTowelX = TOWEL.x + width + TOWEL_GAP;
  // The umbrella stands in the middle between the 2 towels, by their far half.
  const poleX = toFinePixel(TOWEL.x + width + TOWEL_GAP / 2);
  const poleGroundY = toFinePixel(TOWEL.groundY - length * 0.6);
  const left = Math.min(TOWEL.x, poleX - umbrellaHalfWidth) - 1;
  const right = Math.max(rightTowelX + width, poleX + umbrellaHalfWidth) + 1;
  const top = poleGroundY - umbrellaHeight - 1;
  const box = { left, top, width: right - left, height: TOWEL.groundY + 1 - top };
  // The sand moves with the tide, so the towels are drawn in every frame, like the coconuts.
  const drawTowelsAndUmbrella = (colors, time, sky) => {
    const isOpen = isBeachUmbrellaOpen(sky);
    if (isOpen) {
      // The shade of the umbrella on the sand, under it.
      ctx.fillStyle = colors.sandDot;
      ctx.fillRect(poleX - umbrellaHalfWidth + 1, poleGroundY - FINE_PIXEL, 2 * umbrellaHalfWidth - 1, 2 * FINE_PIXEL);
    }
    drawBeachUmbrella(colors, poleX, poleGroundY, umbrellaHeight, umbrellaHalfWidth, isOpen);
    drawBeachTowel(colors, LEFT_TOWEL_STRIPES, TOWEL.x, TOWEL.groundY, width, length);
    drawBeachTowel(colors, RIGHT_TOWEL_STRIPES, rightTowelX, TOWEL.groundY, width, length);
  };
  return makeModel("beach towels and umbrella", box, drawNothing, "front", drawTowelsAndUmbrella);
}

// The umbrella is open by day in good weather, and folded at night, in rain or snow and in a storm.
function isBeachUmbrellaOpen(sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || look.snow > 0 || isTooStormyToBeOut()) {
    return false;
  }
  return true;
}

// A towel that lies flat and points out to the sea, seen from the hill: stripes across it, from its
// far end to its near end, a white fringe at both ends, and a thin shade on the sand on its right
// side, away from the sun. The far end is a bit narrower, because it is further away. stripes are
// the names of its colors, in order. x is its left side at the near end.
const TOWEL_STRIPE_HEIGHT = 2 * FINE_PIXEL;

const TOWEL_FAR_WIDTH_SHARE = 0.8;

function drawBeachTowel(colors, stripes, x, groundY, width, length) {
  const topY = groundY - length;
  const middleX = x + width / 2;
  let rowLeftX = x;
  let rowRightX = x + width;
  for (let dy = 0; dy < length; dy += FINE_PIXEL) {
    // From the far end (0) to the near end (1).
    const nearShare = dy / (length - FINE_PIXEL);
    const rowHalfWidth = toFinePixel((width / 2) * (TOWEL_FAR_WIDTH_SHARE + (1 - TOWEL_FAR_WIDTH_SHARE) * nearShare));
    rowLeftX = toFinePixel(middleX) - rowHalfWidth;
    rowRightX = toFinePixel(middleX) + rowHalfWidth;
    const stripe = Math.floor(dy / TOWEL_STRIPE_HEIGHT) % stripes.length;
    ctx.fillStyle = colors[stripes[stripe]];
    ctx.fillRect(rowLeftX, topY + dy, rowRightX - rowLeftX, FINE_PIXEL);
    ctx.fillStyle = colors.sandDot;
    ctx.fillRect(rowRightX, topY + dy, FINE_PIXEL, FINE_PIXEL);
  }

  // The fringe: a white thread on every other column, 1 fine pixel past each end.
  ctx.fillStyle = colors.towelWhite;
  const farHalfWidth = toFinePixel((width / 2) * TOWEL_FAR_WIDTH_SHARE);
  for (let fringeX = toFinePixel(middleX) - farHalfWidth; fringeX < toFinePixel(middleX) + farHalfWidth; fringeX += 2 * FINE_PIXEL) {
    ctx.fillRect(fringeX, topY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
  for (let fringeX = rowLeftX; fringeX < rowRightX; fringeX += 2 * FINE_PIXEL) {
    ctx.fillRect(fringeX, groundY, FINE_PIXEL, FINE_PIXEL);
  }
}

// A beach umbrella on a pole. Open, it is a flat dome with red and white stripes and a darker rim.
// Folded, its cloth hangs close to the top of the pole.
function drawBeachUmbrella(colors, poleX, groundY, height, halfWidth, isOpen) {
  const topY = groundY - height;
  ctx.fillStyle = colors.beachUmbrellaPole;
  ctx.fillRect(poleX, topY, FINE_PIXEL, height);

  if (!isOpen) {
    const foldedLength = toFinePixel(height * 0.45);
    ctx.fillStyle = colors.beachUmbrella;
    ctx.fillRect(poleX - FINE_PIXEL, topY + FINE_PIXEL, 3 * FINE_PIXEL, foldedLength);
    ctx.fillStyle = colors.beachUmbrellaRim;
    ctx.fillRect(poleX - FINE_PIXEL, topY + FINE_PIXEL + toFinePixel(foldedLength / 2), 3 * FINE_PIXEL, FINE_PIXEL);
    return;
  }

  // The dome: each row is wider than the one above it. The stripes are 3 fine pixels wide.
  const domeHeight = toFinePixel(height * 0.18);
  for (let dy = 0; dy < domeHeight; dy += FINE_PIXEL) {
    const share = 1 - dy / domeHeight;
    const rowHalfWidth = toFinePixel(halfWidth * Math.sqrt(1 - share * share * 0.85));
    for (let dx = -rowHalfWidth; dx < rowHalfWidth; dx += FINE_PIXEL) {
      ctx.fillStyle = colors.beachUmbrella;
      if (Math.floor(dx / (3 * FINE_PIXEL)) % 2 === 0) {
        ctx.fillStyle = colors.beachUmbrellaLight;
      }
      ctx.fillRect(poleX + dx, topY + dy, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.fillStyle = colors.beachUmbrellaRim;
  ctx.fillRect(poleX - halfWidth, topY + domeHeight, 2 * halfWidth, FINE_PIXEL);
}
