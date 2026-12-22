// Where everybody walks, stops and works on the steppe: places in units. life.js says who is there and when.

import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeFloorWay } from "../../whole/strolls.js";

export const HORIZON = 257;
// How high our eyes are over the floor, in meters.
export const EYE = 1.6;

const makeWay = (points) =>
  makeFloorWay(
    points.map(([x, foot]) => ({ x, foot })),
    HORIZON,
    EYE,
  );
// prettier-ignore
export const FOX_WAY = makeWay([[-40, 291], [150, 296], [330, 288], [700, 292]]);

const getPerch = (x, y, foot) => ({
  x,
  y,
  far: getDepth(getFloorAway(foot, HORIZON)) - 0.004,
  size: ((foot - HORIZON) / EYE / 60) * 1.74,
});
// Where a magpie sits: on the wall of the fountain, its trough, 2 poles, the tree, and on the ground.
export const PERCHES = [
  getPerch(516, 252.6, 315),
  getPerch(432, 303, 315),
  getPerch(575, 118.6, 295),
  getPerch(456, 183, 279.5),
  getPerch(226, 205.5, 281),
  getPerch(330, 322, 322),
];
// The nest of the storks on the second pole, and the wet ground at the fountain where they look for frogs.
export const NEST = { x: 455.6, y: 184, foot: 279.5 };
export const STORK_PERCH = getPerch(NEST.x, NEST.y - 5, NEST.foot);
export const FROG_PLACES = [
  { x: 404, foot: 326 },
  { x: 452, foot: 334 },
  { x: 150, foot: 300 },
];

export const BURROWS = [
  { x: 232, foot: 303 },
  { x: 268, foot: 316 },
  { x: 205, foot: 311 },
];

// The fields far behind the railway, at the left.
export const FIELD = { from: -14, to: 104, foot: 262 };
// The dusty road right behind the railway.
export const BACK_ROAD = { foot: 265.4, left: -60, right: 700 };

// The roofs of the village, and its lit windows.
export const CHIMNEYS = [362, 375, 394, 410, 427].map((x) => ({ x, y: 252.5 }));
export const WINDOWS = [361, 373, 377, 393, 409, 413, 427, 440].map((x, i) => ({
  x,
  y: 257.4 - 0.5 * (i % 2),
}));

export const FLOWERS = [
  { x: 224, y: 336 },
  { x: 241, y: 314 },
  { x: 274, y: 296 },
  { x: 384, y: 292 },
  { x: 402, y: 295 },
  { x: 457, y: 332 },
  { x: 534, y: 337 },
];
