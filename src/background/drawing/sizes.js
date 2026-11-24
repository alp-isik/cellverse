// One scale for the whole scene: how many grid steps one meter is, at a place on the ground.
// We look out from a hill, with our eyes EYE_HEIGHT_METERS above the ground. Then a thing that stands
// on the ground further down the screen is closer, and bigger: at the horizon it is 0 steps per meter.
// The cabin door (2 m), the front trees (about 10 m) and the people all follow this scale.
// The size table is in PLAN.md ("Sizes that make sense").

import { HORIZON_Y, toFinePixel } from "./canvas.js";

const EYE_HEIGHT_METERS = 9;

// groundY is the y where the thing stands on the ground.
export function getStepsPerMeter(groundY) {
  return (groundY - HORIZON_Y) / EYE_HEIGHT_METERS;
}

// The size of a thing of this many meters that stands at groundY, in grid steps, on the fine grid.
export function metersToSteps(meters, groundY) {
  return toFinePixel(meters * getStepsPerMeter(groundY));
}
