// Hail: small balls of ice that fall fast, in front of everything, and bounce once on the front ground
// before they are gone. The wind slants them half as much as the rain. Only in a thunderstorm with
// hail (see weather.js).

import {
  FINE_PIXEL,
  HEIGHT,
  SHORE_Y,
  VIEW_TOP,
  WIDTH,
  ctx,
  toFinePixel,
} from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom, wrap } from "../../core/math.js";
import { makeRandomPoints } from "../drawing/points.js";
import { metersToSteps } from "../drawing/sizes.js";
import { getRainSlant } from "./rain.js";

// The most stones, for heavy hail (amount 1).
const MAX_HAILSTONES = 90;
// The stones land on the front ground, below the shore and its slope, never on the water. The hail is
// drawn on the screen, which shows the world from row VIEW_TOP down (see canvas.js).
const LAND_TOP_Y = SHORE_Y + 10 - VIEW_TOP;
const LAND_BOTTOM_Y = HEIGHT - 2;
// Each stone lands at its own height (y). x only spreads the moments the stones start to fall.
const hailstones = makeRandomPoints(MAX_HAILSTONES, LAND_TOP_Y, LAND_BOTTOM_Y, 651);
// In grid steps per second. Hail is heavy, so it falls almost as fast as rain.
const HAIL_FALL_SPEED = 130;
const BOUNCE_SECONDS = 0.3;
// A stone bounces this high off the ground.
const BOUNCE_METERS = 0.25;
const HAIL_COLOR = "#ffffff";

// amount goes from 0 to 1. The stones take a little of the sky's tint, so they are grey at night.
export function drawHail(amount, skyColors, time) {
  const stoneCount = Math.round(MAX_HAILSTONES * amount);
  // Hail is heavy, so the wind slants it half as much as the rain.
  const slant = getRainSlant() * 0.5;
  ctx.fillStyle = mixColors(HAIL_COLOR, skyColors.tint, skyColors.tintAmount * 0.6);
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
    // A stone is 1 fine pixel, about 6 cm at the front: the size of big hail, and the smallest dot.
    const x = toFinePixel(wrap(startX + position.x, WIDTH));
    ctx.fillRect(x, toFinePixel(position.y), FINE_PIXEL, FINE_PIXEL);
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
  // landY is on the screen, and metersToSteps takes the y in the world.
  const height = metersToSteps(BOUNCE_METERS, landY + VIEW_TOP) * 4 * progress * (1 - progress);
  return { x: landY * slant + side * progress * 2, y: landY - height };
}
