// The stars at night, which fade in as the sky gets dark, and now and then a shooting star.

import { FINE_PIXEL, VIEW_TOP, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { pseudoRandom } from "../../core/math.js";
import { makeRandomPoints } from "../drawing/points.js";

const STAR_COLOR = "#fff4d6";

// The stars fill the top 60 rows of the screen (world rows from VIEW_TOP down).
const stars = makeRandomPoints(60, VIEW_TOP, VIEW_TOP + 60, 501);

// A shooting star crosses the sky every SHOOTING_STAR_EVERY_SECONDS, for SHOOTING_STAR_SECONDS.
const SHOOTING_STAR_EVERY_SECONDS = 23;

const SHOOTING_STAR_SECONDS = 0.6;

const SHOOTING_STAR_LENGTH = 9;

// A short streak that falls down to the left, with a tail that fades. pseudoRandom gives each one its
// own place, the same in every frame. brightness is how dark and clear the night is (see frame-loop.js).
export function drawShootingStar(time, brightness) {
  const number = Math.floor(time / SHOOTING_STAR_EVERY_SECONDS);
  const age = (time - number * SHOOTING_STAR_EVERY_SECONDS) / SHOOTING_STAR_SECONDS;
  if (age >= 1) {
    return;
  }
  const startX = 80 + pseudoRandom(number, 81) * (WIDTH - 120);
  const startY = VIEW_TOP + 8 + pseudoRandom(number, 82) * 30;
  // The head moves 30 steps down to the left during its flight.
  const headX = startX - age * 30;
  const headY = startY + age * 15;
  ctx.fillStyle = STAR_COLOR;
  for (let step = 0; step < SHOOTING_STAR_LENGTH; step++) {
    // The tail is behind the head, up to the right, and fades toward its end.
    ctx.globalAlpha = brightness * (1 - age) * (1 - step / SHOOTING_STAR_LENGTH);
    ctx.fillRect(toFinePixel(headX + step), toFinePixel(headY - step / 2), FINE_PIXEL, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}

// brightness goes from 0 (no stars) to 1, so the stars fade in at night.
export function drawStars(time, brightness) {
  ctx.globalAlpha = brightness;
  ctx.fillStyle = STAR_COLOR;
  stars.forEach((star, i) => {
    // Each star blinks at its own moment. Every third star is bigger.
    if (Math.sin(time * 2 + i) > -0.5) {
      let size = FINE_PIXEL;
      if (i % 3 === 0) {
        size = 1;
      }
      ctx.fillRect(star.x, star.y, size, size);
    }
  });
  ctx.globalAlpha = 1;
}
