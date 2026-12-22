// Smoke over a chimney or a fire: puffs that rise, get bigger and drift with the wind.

import { MODE } from "./kinds.js";

const PUFFS = 7;

// x, y: the mouth of the chimney. high: how far the smoke rises, in units. drift: how far it goes to the side in calm air,
// and how much more in the wind. size: of a new puff, and how much it grows. seed: another one for each chimney of a view.
export function drawSmoke(
  stage,
  { x, y, far, high, drift, size, alpha = 0.5, seconds = 7, seed = 0 },
  { time, getWind },
) {
  const wind = getWind(x);
  for (let i = 0; i < PUFFS; i++) {
    const share = (time / seconds + i / PUFFS + seed * 0.31) % 1;
    const curl = 0.06 * high * Math.sin(time * 0.6 + i * 2 + share * 4 + seed);
    stage.add({
      piece: "cloudTiny",
      x: x + (drift[0] + drift[1] * wind) * share + curl,
      foot: y + 1 - high * share,
      far,
      mode: MODE.cloud,
      size: size[0] + size[1] * share,
      alpha: alpha * Math.min(1, share * 7) * (1 - share),
    });
  }
}
