// One wind for everything: the leaves, the grass, the water, the smoke and the sound. Gusts come from the side that the real
// wind comes from and travel over the picture, so the birch bends first, and then the spruce.

import { WIDTH } from "./grid.js";
import { clamp, getNoise } from "./math.js";

// How far a gust travels in a second, and how long one is, in units.
const GUST_SPEED = 62;
const GUST_LENGTH = 190;
const POINTS = 21;

// How strong the wind is at x (in units) at a time in seconds: about 0 to 1, more on a windy day. side: 1 when it blows to the
// right, -1 to the left.
export function getWind(x, time, strength, side = 1) {
  const at = ((side < 0 ? WIDTH - x : x) - time * GUST_SPEED) / GUST_LENGTH;
  // Gusts come in groups, with calm minutes between them.
  const calm = 0.35 + 0.65 * getNoise(time / 23, 4);
  const gust = clamp(getNoise(at, 1) * 1.6 - 0.35) * 0.8 + getNoise(at * 3.1, 2) * 0.2;
  return strength * (0.12 + 0.88 * gust * calm);
}

// How far the wind has carried something since a time, for a wind that is always 1: 1 more each second, and under 0 to the left.
// Counted second by second from its start, so what is on its way never jumps back when the wind gets weaker.
export function getCarry(x, since, time, strength, side = 1) {
  let carried = 0;
  for (let second = 0; second < time - since; second++) {
    const share = Math.min(1, time - since - second);
    carried += getWind(x, since + second + 0.5, strength, side) * share;
  }
  return side * carried;
}

// The wind from the left edge to the right one, for the screen.
export function getWindLine(time, strength, side) {
  return Float32Array.from({ length: POINTS }, (_, i) =>
    getWind((i / (POINTS - 1)) * WIDTH, time, strength, side),
  );
}

export const WIND_POINTS = POINTS;
