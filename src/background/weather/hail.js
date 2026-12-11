// Hail: small balls of ice that fall fast and nearly straight, in front of everything, and bounce once
// on the front ground before they are gone. Only in a thunderstorm with hail (see weather.js).

import { FINE_PIXEL, SHORE_Y, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { makeRandomPoints, pseudoRandom, wrap } from "../drawing/math.js";
import { getRainSlant } from "./rain.js";

// The most stones, for heavy hail (amount 1).
const MAX_HAILSTONES = 90;
// The stones land on the front ground, below the shore and its slope, never on the water.
const LAND_TOP_Y = SHORE_Y + 10;
const LAND_BOTTOM_Y = 178;
// Each stone lands at its own height (y). x only spreads the moments the stones start to fall.
const hailstones = makeRandomPoints(MAX_HAILSTONES, LAND_TOP_Y, LAND_BOTTOM_Y, 651);
// In grid steps per second. Hail is heavy, so it falls almost as fast as rain.
const HAIL_FALL_SPEED = 130;
const BOUNCE_SECONDS = 0.3;
const BOUNCE_HEIGHT = 3;
const HAIL_COLOR = "#ffffff";
// The lower right of a stone, away from the light.
const HAIL_SHADE_COLOR = "#c3d0dc";

// amount goes from 0 to 1. The stones take a little of the sky's tint, so they are grey at night.
export function drawHail(amount, skyColors, time) {
  const stoneCount = Math.round(MAX_HAILSTONES * amount);
  // Hail is heavy, so the wind slants it half as much as the rain.
  const slant = getRainSlant() * 0.5;
  const tintShare = skyColors.tintAmount * 0.6;
  const litColor = mixColors(HAIL_COLOR, skyColors.tint, tintShare);
  const shadeColor = mixColors(HAIL_SHADE_COLOR, skyColors.tint, tintShare);
  for (let i = 0; i < stoneCount; i++) {
    const stone = hailstones[i];
    const fallSeconds = stone.y / HAIL_FALL_SPEED;
    const cycleSeconds = fallSeconds + BOUNCE_SECONDS;
    // Each stone starts its fall at its own moment, and falls at a new x each time.
    const startDelay = (stone.x / WIDTH) * cycleSeconds;
    const stoneTime = time + startDelay;
    const round = Math.floor(stoneTime / cycleSeconds);
    const secondsInCycle = stoneTime - round * cycleSeconds;
    const startX = pseudoRandom(i, round) * WIDTH;
    // Half the stones hop to the right, half to the left.
    const side = i % 2 === 0 ? 1 : -1;
    const position = getStonePosition(stone.y, secondsInCycle, fallSeconds, slant, side);
    const isSmall = i % 4 === 0;
    drawStone(wrap(startX + position.x, WIDTH), position.y, isSmall, litColor, shadeColor);
  }
}

// Where a stone is, from where it started: falling to landY, then one low hop to the side.
function getStonePosition(landY, secondsInCycle, fallSeconds, slant, side) {
  if (secondsInCycle < fallSeconds) {
    const y = secondsInCycle * HAIL_FALL_SPEED;
    return { x: y * slant, y };
  }
  const progress = (secondsInCycle - fallSeconds) / BOUNCE_SECONDS;
  // Up and down again in an arc: 4p(1 - p) is 0 at the start and the end, and 1 in the middle.
  const height = BOUNCE_HEIGHT * 4 * progress * (1 - progress);
  return { x: landY * slant + side * progress * 2, y: landY - height };
}

// A small stone is 1 fine pixel. A big one is 2 by 2, lit from the left, with its lower right in the shade.
function drawStone(x, y, isSmall, litColor, shadeColor) {
  const left = toFinePixel(x);
  const top = toFinePixel(y);
  ctx.fillStyle = litColor;
  if (isSmall) {
    ctx.fillRect(left, top, FINE_PIXEL, FINE_PIXEL);
    return;
  }
  ctx.fillRect(left, top, 2 * FINE_PIXEL, 2 * FINE_PIXEL);
  ctx.fillStyle = shadeColor;
  ctx.fillRect(left + FINE_PIXEL, top + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
}
