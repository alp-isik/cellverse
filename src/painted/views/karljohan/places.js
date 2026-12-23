// Where things are in the painting of Karl Johans gate, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// The street is a level floor, about 3 m under us, that ends on this row.
export const HORIZON = 234.2;
const EYE_METERS = 3.1;
// How many units a meter is on the floor at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The street lamps, the same list as in tools/painted/lights/karljohan.json: the column of the post, the row of the foot, how
// big each one is next to the painted one, and the side of its arm (1: to the right). They stand on both pavements, and the far
// ones are smaller.
// prettier-ignore
const POSTS = [
  { x: 1015, foot: 760, size: 1.2, side: -1 },
  { x: 607, foot: 740, size: 1, side: 1 },
  { x: 857, foot: 706, size: 0.42, side: -1 },
  { x: 684, foot: 705, size: 0.42, side: 1 },
  { x: 835, foot: 698, size: 0.3, side: -1 },
  { x: 702, foot: 695, size: 0.3, side: 1 },
  { x: 815, foot: 691, size: 0.24, side: -1 },
  { x: 712, foot: 687, size: 0.24, side: 1 },
  { x: 801, foot: 685, size: 0.195, side: -1 },
  { x: 718, foot: 681, size: 0.195, side: 1 },
];
// Where the glass of the painted lamp hangs: beside its post, and over its foot.
const GLASS = { aside: 30.5, high: 378 };
// Their light, the row of the foot, and the size.
export const LAMPS = POSTS.map(({ x, foot, size, side }) => ({
  ...toUnits([x + side * GLASS.aside * size, foot - GLASS.high * size]),
  foot: toRow(foot),
  size,
}));
// The dial of the clock tower of the Grand Hotel, and how far away it is.
export const DIAL = { ...toUnits([942.5, 428.5]), half: 2.75, high: 2.9, wide: 0.6, away: 7.2 };
// The foot and the top of the flag pole on the roof of the hotel.
export const FLAG = { ...toUnits([1062, 306]), foot: toRow(370), away: 6 };
// Where a gull can rest: the place for its feet, how far away it is, and how many units a meter is there.
export const PERCHES = [
  { ...toUnits([521, 137]), away: 4.4, meter: 8.8 },
  { ...toUnits([1246, 327]), away: 4.8, meter: 8.4 },
  { ...toUnits([1390, 351]), away: 4.8, meter: 8.4 },
  { ...toUnits([922, 456]), away: 7.7, meter: 4.8 },
];
