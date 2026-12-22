// A long snowfall: the snow settles, and the ground turns white, a bit more each few minutes.

import { getWorldSeconds } from "../../core/time.js";
import { getTestWeatherKind, getWeatherLook } from "./weather.js";

const SNOW_SETTLE_MINUTES = 30;
// It comes in so many steps.
const SETTLE_STEPS = 7;
// When the snowfall started, in world seconds (see time.js), or null while it does not snow. The snow
// settles on the world clock, so it settles faster on a fast day and not while paused.
let snowStartTime = null;

// How much of the snow has settled, from 0 (none) to 1 (a long snowfall). A test snow (?weather=snow) counts as a long one.
export function getSnowfallShare() {
  if (getWeatherLook().snow === 0) {
    snowStartTime = null;
    return 0;
  }
  if (getTestWeatherKind() !== null) {
    return 1;
  }
  if (snowStartTime === null) {
    snowStartTime = getWorldSeconds();
  }
  const minutes = (getWorldSeconds() - snowStartTime) / 60;
  return Math.round(Math.min(1, minutes / SNOW_SETTLE_MINUTES) * SETTLE_STEPS) / SETTLE_STEPS;
}
