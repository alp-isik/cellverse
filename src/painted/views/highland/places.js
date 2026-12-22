// Where everybody walks, stops and lies in the high dry land: places in units. life.js says who is there and when.

import { makeFloorWay } from "../../whole/strolls.js";

export const HORIZON = 160;
// How high our eyes are over the plain, in meters: the pass lies a bit over it.
export const EYE = 4.6;

const makeWay = (points) =>
  makeFloorWay(
    points.map(([x, foot]) => ({ x, foot })),
    HORIZON,
    EYE,
  );

// The herd: where it sleeps, its gate, where it grazes in the morning, drinks at noon and grazes in the evening.
export const CORRAL = { x: 163, foot: 231 };
const GATE = [
  [162, 243],
  [162, 256],
];
export const PASTURES = {
  corral: CORRAL,
  morning: { x: 214, foot: 268 },
  shore: { x: 200, foot: 211 },
  evening: { x: 102, foot: 266 },
};
// From a place in one of them to a place in another one. The corral has only one gate.
export function makeHerdWay(from, to, { isOut = false, isHome = false } = {}) {
  const gate = isOut ? GATE : isHome ? [...GATE].reverse() : [];
  return makeWay([[from.x, from.foot], ...gate, [to.x, to.foot]]);
}

// The wild ones pass far away, between the lake and the corral.
// prettier-ignore
const TO_WILD_PASTURE = [[-40, 213], [96, 214]];
// prettier-ignore
export const WILD_WAY = makeWay([...TO_WILD_PASTURE, [330, 222], [470, 214], [700, 215]]);
export const WILD_AT = makeWay(TO_WILD_PASTURE).length;

// From the left edge to the cairn, and on along the pass.
// prettier-ignore
const TO_CAIRN = [[-34, 297], [250, 295], [336, 293], [420, 306], [488, 306]];
// prettier-ignore
export const PASS_WAY = makeWay([...TO_CAIRN, [530, 333], [690, 338]]);
export const CAIRN_AT = makeWay(TO_CAIRN).length;
// Who rides stays on the path.
// prettier-ignore
export const RIDE_WAY = makeWay([[-60, 306], [250, 304], [350, 304], [440, 318], [530, 342], [720, 346]]);

// The house beside the path, and the way of the girl from school to its door.
export const HOUSE = { x: 531, foot: 187 };
// prettier-ignore
export const SCHOOL_WAY = makeWay([[-30, 262], [270, 260], [410, 222], [470, 209], [502, 191], [HOUSE.x + 1, HOUSE.foot + 0.4]]);

// The track over the plain.
export const TRACK = { foot: 219, left: -60, right: 700 };

// The stone in front where a small animal sits.
export const STONE = { x: 240, y: 310.4, foot: 354 };

// Where birds stand in the shallow water.
export const SHALLOWS = { from: 26, to: 168, foot: 201.5 };

// From the top of the cairn to 2 stones.
export const FLAG_LINES = [
  { from: { x: 579, y: 151 }, to: { x: 474, y: 267 }, sag: 13, count: 19 },
  { from: { x: 581, y: 151 }, to: { x: 668, y: 226 }, sag: 9, count: 14 },
];
export const CAIRN_FOOT = 297.5;
