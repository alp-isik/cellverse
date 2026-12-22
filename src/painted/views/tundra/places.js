// Where everybody walks, stands and swims at the coast of the tundra: places in units. life.js says who is there and when.

import { makeFloorWay } from "../../whole/strolls.js";

export const HORIZON = 142;
// How high our eyes are over the sea, in meters.
export const EYE = 5.7;

const makeWay = (points) =>
  makeFloorWay(
    points.map(([x, foot]) => ({ x, foot })),
    HORIZON,
    EYE,
  );

// How far away the headland lies, the same as in tools/painted/tundra_painting.py: what floats at its tip goes behind it.
export const HEADLAND_AWAY = 8.4;
// The houses or the station on the gravel of the headland.
export const HOME = { x: 101, foot: 163.4 };

// From the left edge along the shore, and out behind the boulders.
// prettier-ignore
export const SHORE_WAY = makeWay([[-40, 283], [150, 281], [300, 288], [440, 291], [560, 288], [700, 286]]);
// People keep away from the penguins.
// prettier-ignore
export const STATION_WAY = makeWay([[-40, 300], [200, 299], [330, 296], [440, 293], [700, 288]]);
// A bit nearer: who rides.
// prettier-ignore
export const RIDE_WAY = makeWay([[-170, 294], [140, 291], [330, 295], [470, 296], [830, 292]]);

// A way of the reindeer, and where on it they stop to graze.
const makeHerdWay = (there, on) => ({
  ...makeWay([...there, ...on]),
  pastureAt: makeWay(there).length,
});
// By day they keep away from people: they graze on the slope of the headland, and go back the way they came.
// prettier-ignore
export const SLOPE = makeHerdWay([[-70, 236], [104, 230]], [[-80, 240]]);
// While the houses sleep, they come close, between the pool and the shore.
// prettier-ignore
export const MEADOW = makeHerdWay([[-60, 262], [150, 268], [262, 279]], [[420, 284], [720, 280]]);
export const MUSK_OXEN = [
  { x: 34, foot: 232 },
  { x: 66, foot: 226 },
  { x: 18, foot: 241 },
];
// prettier-ignore
export const FOX_WAY = makeWay([[-40, 303], [120, 296], [250, 288], [430, 290], [700, 284]]);
export const FOX_BED = { x: 128, foot: 262 };

// On the ice of the bay.
// prettier-ignore
export const BEAR_WAY = makeWay([[700, 178], [470, 184], [330, 176], [262, 163], [150, 158]]);
export const SEALS = [
  { x: 338, foot: 203 },
  { x: 392, foot: 191 },
  { x: 284, foot: 194 },
  { x: 520, foot: 206 },
];
export const EMPERORS = { x: 330, foot: 197 };

// On the gravel of the landing beach.
export const WALRUSES = [
  { x: 101, foot: 214 },
  { x: 117, foot: 224 },
  { x: 128, foot: 209 },
];

// The colony of the small penguins, and their way to the water.
export const COLONY = { x: 128, foot: 254 };
// prettier-ignore
export const PENGUIN_WAY = makeWay([[178, 263], [203, 257], [219, 252]]);
export const WATER_EDGE = { x: 237, foot: 247 };

// Where a skua sits: on 2 of the boulders, and on the ground.
export const SKUA_PERCHES = [
  { x: 578, y: 250, far: 0.29, size: 0.62 },
  { x: 497, y: 281.5, far: 0.285, size: 0.68 },
  { x: 160, y: 293, far: 0.34, size: 0.56 },
];

// The water: where whales come up, where the boat goes, and where ice floats.
export const WHALES = { x: 372, foot: 196 };
export const BOAT_WAY = { foot: 160.5, left: 150, right: 700 };
export const BERG_FOOT = 162;
// Where somebody lets a balloon go.
// prettier-ignore
export const BALLOON_WAY = makeWay([[-30, 300], [300, 297]]);
