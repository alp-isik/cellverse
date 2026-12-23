// The level floor of a view: the sea, the beach. The nearer to the horizon a row is, the farther away it lies. Far
// away counts in "bottoms": 1 is the floor at the lower edge of the picture. The mask holds it as one byte, in steps
// that grow with the distance, so near and far are both exact enough.

import { HEIGHT, WIDTH } from "../engine/grid.js";
import { clamp } from "../engine/math.js";

export const NEAREST = 0.15;
export const FARTHEST = 60;

// How far the floor is at a row, in units from the top.
export function getFloorAway(row, horizon) {
  return Math.min(FARTHEST, (HEIGHT - horizon) / Math.max(0.01, row - horizon));
}

// The row of the floor that lies this far away.
function getFloorRow(away, horizon) {
  return horizon + (HEIGHT - horizon) / away;
}

// From 0 (at our nose) to 1 (the horizon): what the depth of the picture counts in.
export function getDepth(away) {
  return clamp(Math.log(away / NEAREST) / Math.log(FARTHEST / NEAREST));
}

// How deep in the picture the floor is at a row.
export const getFloorDepth = (row, horizon) => getDepth(getFloorAway(row, horizon));

// A place on the floor from above, { across, away }, both in bottoms, and back to the picture.
export function toFloor(x, row, horizon) {
  const away = getFloorAway(row, horizon);
  return { across: ((x - WIDTH / 2) / (HEIGHT - horizon)) * away, away };
}

export function toPicture({ across, away }, horizon) {
  return {
    x: WIDTH / 2 + (across * (HEIGHT - horizon)) / away,
    row: getFloorRow(away, horizon),
  };
}
