// The towers that shine in their own light at night: when it goes on, when it goes off, and when the Eiffel Tower sparkles.

import { step } from "../engine/math.js";

// The Eiffel Tower is golden until 23:45.
export const EIFFEL_LIGHT = { color: [1.0, 0.72, 0.3], until: 23.75 };
const SPARKLE_HOURS = 5 / 60;
// A tower that went dark in the night stays dark until the next evening, so its light counts only after this hour.
const NOON = 12;

// How strong the light of a tower is, from 0 to 1. It comes in the first dark minutes after the sunset, and all of it goes off at
// once. night: how dark the sky is, from 0 to 1.
export function getTowerShine({ until }, { clock, night }) {
  return clock > NOON && clock < until ? step(night, 0, 0.2) : 0;
}

// In the first 5 minutes of each hour many small lamps flash on the golden tower.
export const isSparkling = (clock) => clock % 1 < SPARKLE_HOURS;
