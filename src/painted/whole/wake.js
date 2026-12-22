// The wake of a boat that is seen from the side, from low over the water.

import { getNoise, getRandom } from "../engine/math.js";

const FOAM = [0.8, 0.87, 0.87];
// A bit of foam comes every so many units.
const EVERY = 4;

// The screw leaves a white trail that breaks up, and the bow a wave that runs out toward us. The far arm of it is hidden
// behind the hull, and seen from so low everything lies close together.
// side: 1 when the boat goes to the left. half: half its length. speed: in units a second. way: how far it has come, in units.
export function drawWake(stage, { x, foot, far, side, half, speed, way = null }, time) {
  const stern = x + side * half * 0.94;
  const long = speed * 9;
  const count = Math.round(8 + 2.4 * speed);
  const look = { color: FOAM, far: far - 0.003 };
  const gone = (way ?? time * speed) / EVERY;
  for (let i = 0; i < count; i++) {
    // Each bit of foam stays where it was made, and the boat goes on.
    const number = Math.floor(gone) - i;
    const behind = gone - number;
    const share = (behind * EVERY) / long;
    if (share > 1) {
      continue;
    }
    const at = stern + side * behind * EVERY;
    const wide = (2.4 + 4.6 * getRandom(number, 7)) * (1 - 0.5 * share);
    const y = foot + (getRandom(number, 8) - 0.35) * (0.7 + 1.5 * share);
    const alpha = 0.85 * (1 - share) ** 1.4;
    stage.addLine({ x: at - wide / 2, y }, { x: at + wide / 2, y }, { ...look, width: 0.6, alpha });
    // The arm of the bow wave, farther and farther out.
    const arm = x - side * half * 0.9 + side * behind * EVERY;
    const out = foot + 0.25 + 3.4 * share + 0.25 * getNoise(time * 1.6, number);
    const light = { ...look, width: 0.45, alpha: 0.5 * (1 - share) };
    stage.addLine({ x: arm - wide * 0.4, y: out }, { x: arm + wide * 0.4, y: out + 0.15 }, light);
  }
}
