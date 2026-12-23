// Where things are in the painting of the Thames, in units (see engine/grid.js): the paving, the river, the bridge and its
// road. Measured in the painting, and on the map for the road: we stand 106 m north of the bridge.

import { HEIGHT, WIDTH } from "../../engine/grid.js";
import lamps from "./lamps.json";

// The paving is one level floor that ends on this row.
export const HORIZON = 175;
// The river lies deeper: the row of its horizon, and how many units under it the water is that lies 1 bottom away. The same
// numbers as in tools/painted/thames_painting.py.
export const RIVER = [215.6, 160];

// Turns a place on the painted sheet, as a picture viewer shows it, into units.
const SHEET_TOP = 78;
const UNIT = 2.4;
export const toUnits = ([x, y]) => ({ x: x / UNIT, y: (y - SHEET_TOP) / UNIT });

// The value at x on a line through some points: [[x, value], ...].
export function followLine(line, x) {
  const next = line.findIndex(([at]) => at >= x);
  if (next === -1) {
    return line.at(-1)[1];
  }
  if (next === 0) {
    return line[0][1];
  }
  const [[fromX, from], [toX, to]] = [line[next - 1], line[next]];
  return from + ((to - from) * (x - fromX)) / (toX - fromX);
}

// How far away the water is at a row, at low tide.
export const getRiverAway = (row) => RIVER[1] / Math.max(0.5, row - RIVER[0]);
// The row of the water with the tide in it. tide: see getTide in river.js.
export const getTideRow = (row, tide) => RIVER[0] + (row - RIVER[0]) * (1 - tide);

// The bridge: the upper edge of its parapet, and how far away it is.
const DECK = [
  [0, 196.3],
  [125, 198.8],
  [181, 200],
  [238, 202.5],
  [309, 205],
  [358, 206.3],
  [418, 207.9],
  [450, 208.8],
];
// Each arch with the pier at its right end is as far away as that pier: where it ends, and the row of the water there.
const SPANS = [
  [147.5, 243.3],
  [245, 237.9],
  [315, 232.9],
  [362.5, 230.4],
  [396, 227.9],
  [419, 225.4],
];
// Behind the trees on the far bank.
const FAR_END = 27;

export function getBridgeAway(x) {
  const span = SPANS.find(([end]) => x <= end);
  return span === undefined ? FAR_END : getRiverAway(span[1]);
}

// A place on the road over the bridge, so many meters from our bank: { x, row (the top of the parapet before it), meter (how
// many units a meter is), aside (how much of a long thing there we see from the side, from 0 to 1) }.
export function getRoadPlace(meters) {
  const deep = 51.4 + 0.8746 * meters;
  const meter = WIDTH / 2 / Math.tan((32.5 * Math.PI) / 180) / deep;
  const onMap = WIDTH / 2 + meter * (0.4848 * meters - 92.7);
  // The painted bridge is a bit wider than the one on the map.
  const x = 137.5 + (onMap - 132.9) * 1.138;
  return {
    x,
    row: followLine(DECK, x),
    meter,
    aside: Math.max(0.42, 0.95 - 0.0012 * Math.max(0, x - 90)),
  };
}
export const ROAD = { from: 38, to: 296 };

// The lamps on the bridge: the glass of each one, and the row of the water under it.
export const BRIDGE_LAMPS = [
  { at: [330, 500], size: 1, water: 243.5 },
  { at: [571, 516], size: 0.85, water: 238 },
  { at: [742, 528], size: 0.72, water: 233 },
  { at: [859, 539], size: 0.6, water: 230.5 },
  { at: [942, 548], size: 0.5, water: 228 },
  { at: [1004, 554], size: 0.45, water: 225.5 },
].map(({ at, ...lamp }) => ({ ...lamp, ...toUnits(at) }));
// The big lamps on the river wall: the glass, and the foot of the wall under them.
export const WALL_LAMPS = [
  { ...toUnits([109, 494]), foot: 291 },
  { ...toUnits([690, 510]), foot: 321 },
];
export const TOWER = { away: 25, x: 405, ...{ lantern: toUnits([972, 311]) } };
// The string of small lamps on the wall of the far bank. tools/painted/far_lamps.py draws their posts.
export const BANK_LAMPS = lamps.map(({ x, top }) => toUnits([x + 0.5, top + 1]));
export const DIALS = [
  { ...toUnits([961.5, 380.5]), half: 5.4, high: 5.6 },
  { ...toUnits([996.5, 381.5]), half: 2.9, high: 5.6 },
];
export const FLAG_POLE = toUnits([442, 317]);
export const BOTTOM = HEIGHT;
