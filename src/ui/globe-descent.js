// When does a zoom on the globe go on down into a city? Only on purpose: the globe stands as near as it goes, the zoom has
// rested for a moment, and then comes a clear push. So a long scroll, or a touchpad that rolls on, ends at that stop.

import { isZoomAtMost } from "../world/globe/globe-zoom.js";

const REST_MS = 250;
// 2 clicks of a mouse wheel (see globe-zoom-input.js), or fingers that spread by a third.
const PUSH_DOUBLINGS = 0.4;
// After this long, a new push starts from nothing.
const FORGET_MS = 1500;

let push = 0;
let hasRested = false;
let lastMs = -Infinity;

export function forgetDescentPush() {
  push = 0;
  hasRested = false;
}

// Counts a step of the zoom (more than 0: nearer) at this time. ms: the time of the event itself, because a busy page handles
// it late, and that is no rest of the hand. True when it is a push down into the city under the pointer.
export function addDescentPush(doublings, ms) {
  const quietMs = ms - lastMs;
  lastMs = ms;
  if (!isZoomAtMost() || doublings < 0) {
    forgetDescentPush();
    return false;
  }
  if (quietMs >= FORGET_MS) {
    push = 0;
  }
  if (quietMs >= REST_MS) {
    hasRested = true;
  }
  if (!hasRested) {
    return false;
  }
  push += doublings;
  return push >= PUSH_DOUBLINGS;
}
