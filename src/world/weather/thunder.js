// Thunder: in a storm, lightning strikes at uneven times (see getStrike). The bolt comes down from the
// bottom of a storm cloud to the far land at the horizon. It is drawn in the sky layer, so the
// mountains and the land in front hide its lower end, like a strike far away. The whole scene
// flashes white for a moment, in front of everything, unless the visitor asked for less motion.

import { HEIGHT, HORIZON_Y, WIDTH, ctx } from "../drawing/canvas.js";
import { pseudoRandom } from "../../core/math.js";
import { drawLine } from "../drawing/shapes.js";
import { WEATHER_CLOUDS, getCloudX } from "../sky/clouds.js";
import { getWeatherLook } from "./weather.js";
import { prefersLessMotion } from "../../core/device.js";

// The time is cut into turns this long. Most of them have one strike, at a moment of its own.
const TURN_SECONDS = 8;
const LATEST_IN_TURN = 7;
const TURNS_WITH_STRIKE = 0.82;
const FLASH_SECONDS = 0.3;
// Most bolts strike 2 or 3 times through the same air. Never more: over 3 flashes in a second can hurt.
const MOST_FLASHES = 3;
const FLASH_AGAIN_AFTER = [0.14, 0.32];
const BOLT_COLOR = "#fffbe8";
const FLASH_COLOR = "#ffffff";

// The bolt goes down in short zigzag steps.
const BOLT_STEP_HEIGHT = 6;
// A bolt starts at least this far from the sides of the screen, so it is seen whole.
const BOLT_SIDE_MARGIN = 10;

// The number of the last strike, the time it struck, and how far its flash has faded:
// fade is 1 at the strike and 0 when the flash is over. The painted views use it too.
export function getStrike(time) {
  let number = Math.floor(time / TURN_SECONDS);
  while (!hasStrike(number) || getStrikeTime(number) > time) {
    number -= 1;
  }
  const strikeTime = getStrikeTime(number);
  return { number: number, time: strikeTime, fade: getFlicker(number, time - strikeTime) };
}

// How bright a strike is so many seconds after its start: each flash is weaker than the one before it.
function getFlicker(number, seconds) {
  const [soonest, latest] = FLASH_AGAIN_AFTER;
  const count = 1 + Math.floor(pseudoRandom(number, 5) * MOST_FLASHES);
  let brightest = 0;
  let start = 0;
  for (let flash = 0; flash < count && seconds >= start; flash++) {
    brightest = Math.max(brightest, 1 - 0.18 * flash - (seconds - start) / FLASH_SECONDS);
    start += soonest + (latest - soonest) * pseudoRandom(number, 20 + flash);
  }
  return brightest;
}

const hasStrike = (number) => number === 0 || pseudoRandom(number, 7) < TURNS_WITH_STRIKE;
// The first strike comes at once.
const getStrikeTime = (number) =>
  number <= 0
    ? number * TURN_SECONDS
    : TURN_SECONDS * number + pseudoRandom(number, 6) * LATEST_IN_TURN;

// Where a bolt starts: under the bottom puffs of a storm cloud, at the time of the strike.
// pseudoRandom gives each strike its own place under the cloud.
function getBoltStart(cloud, strike) {
  const bottomPuffs = cloud.puffs.filter((puff) => puff.dy === 0);
  const cloudX = getCloudX(cloud, strike.time);
  const left = cloudX + bottomPuffs[0].dx;
  const right = cloudX + bottomPuffs[bottomPuffs.length - 1].dx;
  return { x: left + pseudoRandom(strike.number, 1) * (right - left), y: cloud.y + 1 };
}

// The bolt starts under a storm cloud that is on the screen. pseudoRandom picks the cloud.
// When no storm cloud is on the screen, the strike has only its flash.
export function drawLightningBolt(time) {
  if (!getWeatherLook().thunder) {
    return;
  }
  const strike = getStrike(time);
  if (strike.fade === 0) {
    return;
  }
  const starts = WEATHER_CLOUDS.map((cloud) => getBoltStart(cloud, strike)).filter(
    (start) => start.x >= BOLT_SIDE_MARGIN && start.x <= WIDTH - BOLT_SIDE_MARGIN,
  );
  if (starts.length === 0) {
    return;
  }
  const start = starts[Math.floor(pseudoRandom(strike.number, 2) * starts.length)];

  ctx.fillStyle = BOLT_COLOR;
  ctx.globalAlpha = strike.fade;
  let x = start.x;
  for (let y = start.y; y < HORIZON_Y; y += BOLT_STEP_HEIGHT) {
    const nextX = x + (pseudoRandom(strike.number, y) - 0.5) * 8;
    drawLine(x, y, nextX, y + BOLT_STEP_HEIGHT, 1);
    x = nextX;
  }
  ctx.globalAlpha = 1;
}

export function drawLightningFlash(time) {
  const strike = getStrike(time);
  if (strike.fade === 0 || prefersLessMotion()) {
    return;
  }
  ctx.fillStyle = FLASH_COLOR;
  ctx.globalAlpha = 0.35 * strike.fade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.globalAlpha = 1;
}
