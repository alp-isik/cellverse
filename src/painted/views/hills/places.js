// Where everybody walks, stops and works on the dry hills: places in units. visits.js says who is there and when.

export const HORIZON = 148;
// How high our eyes are over the floor, in meters.
export const EYE = 3.85;

// The lane from the village to the gap in the wall, in pixels of the painting. It begins behind the bushes under the houses.
const LANE_PIXELS = [
  [600, 462],
  [618, 466],
  [655, 481],
  [672, 495],
  [628, 510],
  [580, 526],
  [562, 540],
  [592, 556],
  [588, 568],
  [540, 586],
  [502, 604],
  [500, 624],
  [548, 648],
  [622, 672],
  [664, 700],
  [676, 742],
];
export const LANE = LANE_PIXELS.map(([x, y]) => ({ x: x / 2.4, foot: (y - 78) / 2.4 }));
// Right behind the gap, on the terrace.
export const GATE = { x: 272, foot: 290 };
// Along the terrace out of the picture, to the left.
export const LEFT = [
  { x: 180, foot: 297 },
  { x: -34, foot: 300 },
];

// Under the old tree: the table of the friends, and the net for the olives.
export const TABLE = { x: 570, foot: 306 };
export const NET = { x: 440, foot: 311 };
export const SHADE = [
  { x: 524, foot: 305 },
  { x: 556, foot: 310 },
  { x: 430, foot: 306 },
  { x: 540, foot: 318 },
  { x: 410, foot: 314 },
  { x: 476, foot: 316 },
];
// Where the flock grazes: the terrace at the left.
export const MEADOW = [
  { x: 64, foot: 289 },
  { x: 108, foot: 295 },
  { x: 146, foot: 287 },
  { x: 190, foot: 293 },
  { x: 30, foot: 293 },
  { x: 86, foot: 285 },
];

// The top of the wall, for the cat: how high it is over its foot, in units. From the left edge to the gap, and from behind the
// old tree to the gap.
export const WALL = {
  foot: 280,
  left: { up: 30.5, from: -16, spots: [226, 172] },
  right: { up: 30, from: 486, spots: [398, 336] },
};
