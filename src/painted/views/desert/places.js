// Where everybody walks, stops and works at the oasis: places in units, from pixels of the painted sheet, and the ways
// between them. life.js says who is there and when.

import { clamp } from "../../engine/math.js";
import { getFloorAway } from "../../whole/floor.js";
import { makeFloorWay } from "../../whole/strolls.js";

export const HORIZON = 163;
// How high our eyes are over the floor, in meters.
export const EYE = 3.9;

const toUnits = ([x, y]) => ({ x: x / 2.4, foot: (y - 78) / 2.4 });
const makeWay = (points) => makeFloorWay(points.map(toUnits), HORIZON, EYE);

// The big dune: how far away it is at a row. It gets farther from its foot to its peak (see tools/painted/).
const DUNE = { foot: 234.2, peak: 47.5, away: 11 };

export function getDuneAway(row) {
  if (row > DUNE.foot) {
    return getFloorAway(row, HORIZON);
  }
  const near = getFloorAway(DUNE.foot, HORIZON);
  const high = clamp((DUNE.foot - row) / (DUNE.foot - DUNE.peak));
  return near * (DUNE.away / near) ** high;
}

// How many units a meter is on the dune.
export const getDuneMeter = (row) => (360 - HORIZON) / EYE / getDuneAway(row);

// From the left edge along the foot of the dune, and then up its crest to the peak.
// prettier-ignore
const CREST = [
  [-60, 716], [130, 712], [330, 690], [470, 654], [552, 616], [500, 592], [452, 562],
  [414, 528], [405, 500], [416, 476], [450, 450], [495, 422], [510, 400], [503, 376],
  [470, 346], [438, 316], [428, 284], [438, 252], [470, 217], [510, 194],
].map(toUnits);
const CREST_LEGS = CREST.slice(1).map((to, i) => {
  const from = CREST[i];
  const meters = Math.hypot(to.x - from.x, to.foot - from.foot) / getDuneMeter(from.foot);
  return { from, to, meters };
});
export const CREST_LENGTH = CREST_LEGS.reduce((sum, { meters }) => sum + meters, 0);

export function getCrestPlace(meters) {
  let rest = meters;
  const leg = CREST_LEGS.find((own) => (rest -= own.meters) <= 0) ?? CREST_LEGS.at(-1);
  const share = clamp(1 + rest / leg.meters);
  const at = (name) => leg.from[name] + (leg.to[name] - leg.from[name]) * share;
  return { x: at("x"), foot: at("foot"), side: leg.to.x > leg.from.x ? 1 : -1 };
}

// The skyline of the big dune, where the wind takes the sand off.
// prettier-ignore
export const RIDGE = [
  [150, 325], [300, 285], [430, 235], [512, 192], [580, 234], [650, 280], [740, 336], [845, 398],
].map(([x, y]) => ({ x: x / 2.4, y: (y - 78) / 2.4 }));

// The herder and his camels: from the left edge to the end of the pool, and then past the gardens to the right.
// prettier-ignore
const TO_POOL = [[-160, 708], [120, 690], [330, 664], [470, 640], [560, 630], [640, 652]];
// prettier-ignore
export const CARAVAN_WAY = makeWay([
  ...TO_POOL, [800, 676], [1040, 690], [1720, 702],
]);
export const DRINK_AT = makeWay(TO_POOL).length;

// From the door of the house between the beds to the open sand, and to the right edge.
// prettier-ignore
const DOOR = [[1179, 582], [1157, 604], [1156, 652]];
// prettier-ignore
export const YARD_WAY = makeWay([...DOOR, [1010, 690], [905, 706]]);
// prettier-ignore
export const BASKET_WAY = makeWay([...DOOR, [1250, 668], [1640, 680]]);
// prettier-ignore
export const BED_WAY = makeWay([[1179, 582], [1240, 628]]);

// The way of the animals that cross the sand, from the right edge to the left one.
// prettier-ignore
export const NIGHT_WAY = makeWay([
  [1640, 800], [1330, 772], [1060, 800], [700, 770], [380, 730], [-60, 716],
]);

// Somebody who only passes, where no village is.
// prettier-ignore
export const STROLL_WAY = makeWay([[-144, 707], [1680, 716]]);

// Where the bunches of dates hang, and the row of the foot of their palm.
export const DATES = [
  { x: 509, y: 104, foot: 214 },
  { x: 522, y: 103, foot: 214 },
  { x: 415, y: 128, foot: 211 },
  { x: 422, y: 127, foot: 211 },
  { x: 596, y: 135, foot: 200 },
  { x: 604, y: 134, foot: 200 },
  { x: 369, y: 149, foot: 213 },
  { x: 474, y: 139, foot: 198 },
];
