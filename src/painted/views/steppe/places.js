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
// The way of a flock: over the meadow, across the road and along the trough to the right edge.
// prettier-ignore
const TO_MEADOW = [[-70, 286], [250, 288]];
// prettier-ignore
const TO_TROUGH = [...TO_MEADOW, [340, 296], [402, 313]];
// prettier-ignore
export const FLOCK_WAY = makeWay([...TO_TROUGH, [470, 330], [740, 335]]);
export const MEADOW_AT = makeWay(TO_MEADOW).length;
export const TROUGH_AT = makeWay(TO_TROUGH).length;

// The horses come from far left, graze behind the tree, and run on behind the fountain.
// prettier-ignore
const TO_PASTURE = [[-90, 274], [190, 275]];
// prettier-ignore
export const HORSE_WAY = makeWay([...TO_PASTURE, [740, 274]]);
export const PASTURE_AT = makeWay(TO_PASTURE).length;

// prettier-ignore
export const RIDER_WAY = makeWay([[-80, 299], [392, 303], [740, 300]]);
// Before the end of the trough.
export const RIDER_STOP_AT = makeWay([
  [-80, 299],
  [392, 303],
]).length;

// From the right edge to the spout of the fountain.
// prettier-ignore
export const WATER_WAY = makeWay([[690, 328], [560, 322], [482, 318]]);

// From the left edge to the place where the kite flies.
// prettier-ignore
export const KITE_WAY = makeWay([[-30, 303], [268, 306]]);

// prettier-ignore
export const FOX_WAY = makeWay([[-40, 291], [150, 296], [330, 288], [700, 292]]);

// People who only pass, where no village is.
// prettier-ignore
export const STROLL_WAY = makeWay([[-60, 296], [400, 322], [700, 330]]);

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
export const STORK_PERCHES = [
  getPerch(NEST.x, NEST.y - 5, NEST.foot),
  getPerch(NEST.x, NEST.y - 5, NEST.foot),
  getPerch(404, 324, 324),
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
