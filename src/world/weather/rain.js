// Rain: thin streaks that fall fast, in front of everything. The wind slants them.

import { FINE_PIXEL, HEIGHT, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom, wrap } from "../../core/math.js";
import { makeRandomPoints } from "../drawing/points.js";
import { getWeatherLook } from "./weather.js";
import { getWindSpeed } from "./wind.js";

// The most streaks, for heavy rain (amount 1).
const MAX_RAIN_STREAKS = 220;
const rainStreaks = makeRandomPoints(MAX_RAIN_STREAKS, 0, HEIGHT, 601);
const RAIN_FALL_SPEED = 160;
const RAIN_COLOR = "#c8d8ea";
// How many fine pixels long a streak is.
const RAIN_STREAK_LENGTH = 6;

// How far the rain moves sideways for each step down. A strong wind slants it more: at 40 km/h, a
// streak moves 1 step sideways for each step down. Hail uses half of it (see hail.js).
export function getRainSlant() {
  return Math.min(1, getWindSpeed() / 40) + 0.3;
}

// amount goes from 0 to 1. The streaks take half of the sky's tint: they are darker at night,
// but they still catch some light, or they vanish against the dark.
export function drawRain(amount, skyColors, time) {
  const streakCount = Math.round(MAX_RAIN_STREAKS * amount);
  const slant = getRainSlant();
  ctx.fillStyle = mixColors(RAIN_COLOR, skyColors.tint, skyColors.tintAmount * 0.5);
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < streakCount; i++) {
    const streak = rainStreaks[i];
    // Some fall a little faster than others.
    const fallSpeed = RAIN_FALL_SPEED * (1 + (i % 3) * 0.15);
    const y = (streak.y + time * fallSpeed) % HEIGHT;
    const x = wrap(streak.x + y * slant, WIDTH);
    // A streak is a short line of fine pixels down a slope.
    for (let step = 0; step < RAIN_STREAK_LENGTH; step++) {
      const stepX = toFinePixel(x + step * slant * FINE_PIXEL);
      const stepY = toFinePixel(y + step * FINE_PIXEL);
      ctx.fillRect(stepX, stepY, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}

// Rings on the water where the drops land: small ovals that grow and fade. Lakes and the sea call
// it after their water, before the land, so the land covers rings that fall outside the water.
// topY and bottomY are the top and bottom of the water. pseudoRandom gives each ring its place.
const MAX_RAIN_RINGS = 30;
const RAIN_RING_SECONDS = 0.8;
const RAIN_RING_COLOR = "#d8e6f2";

// How many of maxCount rings show in the rain now: all of them in a storm, none when it is dry.
// The rings on the lakes and on the puddles (see walk-path.js) both use it.
export function getRainRingCount(maxCount) {
  return Math.round(maxCount * getWeatherLook().rain);
}

export function drawRainRings(topY, bottomY, time, sky) {
  const ringCount = getRainRingCount(MAX_RAIN_RINGS);
  if (ringCount === 0) {
    return;
  }
  ctx.fillStyle = mixColors(RAIN_RING_COLOR, sky.colors.tint, sky.colors.tintAmount * 0.5);
  for (let i = 0; i < ringCount; i++) {
    // Each ring starts at its own moment, and lands at a new place each time.
    const ringTime = time + i * 0.37;
    const round = Math.floor(ringTime / RAIN_RING_SECONDS);
    const age = (ringTime % RAIN_RING_SECONDS) / RAIN_RING_SECONDS;
    const x = toFinePixel(pseudoRandom(i, round) * WIDTH);
    const y = toFinePixel(topY + 2 + pseudoRandom(round, i) * (bottomY - topY - 4));
    const halfWidth = toFinePixel(0.5 + age * 2.5);
    ctx.globalAlpha = 0.7 * (1 - age);
    // An oval: a short line above and below, and a dot at each end.
    ctx.fillRect(x - halfWidth * 0.5, y - FINE_PIXEL, halfWidth, FINE_PIXEL);
    ctx.fillRect(x - halfWidth * 0.5, y + FINE_PIXEL, halfWidth, FINE_PIXEL);
    ctx.fillRect(x - halfWidth, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x + halfWidth, y, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}
