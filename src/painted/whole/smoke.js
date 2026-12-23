// Smoke over a chimney or a fire. Each puff keeps the way that the wind has blown it since it left the chimney, so the plume
// bends in a gust, from its foot to its top.

import { getRandom } from "../engine/math.js";
import { MODE } from "./kinds.js";

const PUFFS = 13;
const PIECES = ["cloudTiny", "cloudSoft", "cloudRagged"];
// How big each piece is next to the first one.
const SIZES = [1.35, 0.8, 0.62];

// x, y: the mouth of the chimney. high: how far the smoke rises, in units. drift: how far it goes to the side in calm air,
// and how much more in the wind. size: of a new puff, and how much it grows. seed: another one for each chimney of a view.
export function drawSmoke(
  stage,
  { x, y, far, high, drift, size, alpha = 0.5, seconds = 7, seed = 0 },
  { time, windSide = 1, getCarry },
) {
  const every = seconds / PUFFS;
  const last = Math.floor(time / every + seed * 3.7);
  for (let i = 0; i < PUFFS; i++) {
    const puff = last - i;
    const born = (puff - seed * 3.7) * every;
    const share = (time - born) / seconds;
    const own = getRandom(puff % 9973, seed + 7);
    // It leaves the pipe fast and straight. Higher up it is slow, and the wind has it.
    const carried = drift[0] * windSide * share + (drift[1] * getCarry(x, born)) / seconds;
    const curl = 0.07 * high * share * Math.sin(time * 0.7 + own * 6);
    const kind = Math.floor(own * PIECES.length);
    stage.add({
      piece: PIECES[kind],
      x: x + carried * (0.35 + 0.65 * share) + curl,
      foot: y + 1 - high * share ** 0.8 * (0.86 + 0.28 * own),
      far,
      mode: MODE.smoke,
      size: (size[0] + size[1] * share) * SIZES[kind],
      alpha: Math.min(0.95, 1.5 * alpha) * Math.min(1, share * 9) * (1 - share),
      turn: 0.9 * (own * 5 - Math.floor(own * 5)) - 0.45,
      side: puff % 2 === 0 ? 1 : -1,
    });
  }
}
