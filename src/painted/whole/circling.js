// Big birds that use the warm air: wide circles higher and higher, with no beat of a wing.

import { clamp } from "../engine/math.js";
import { getDepth } from "./floor.js";

const LONGEST = 76;

// x, y: the middle of the first circle. count: how many birds. seconds: since they came. seed: where they start.
export function drawCircling(stage, { piece, x, y, count = 2, size = 0.32, seconds, seed }) {
  const turn = seconds * 0.17 + seed;
  const alpha = clamp(Math.min(seconds, LONGEST - seconds) / 2);
  for (let i = 0; i < count; i++) {
    const own = turn + i * 2.4;
    stage.add({
      piece,
      x: x + 34 * i + (92 + 20 * i) * Math.cos(own),
      foot: y + 17 * Math.sin(own) - 0.15 * seconds,
      far: getDepth(14 + 4 * Math.sin(own)),
      size: size + 0.07 * Math.sin(own),
      side: Math.sin(own) > 0 ? -1 : 1,
      alpha,
    });
  }
}
