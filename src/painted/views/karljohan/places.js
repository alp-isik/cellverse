// Where things are in the painting of Karl Johans gate, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// The street is a level floor, about 3 m under us, that ends on this row.
export const HORIZON = 234.2;
const EYE_METERS = 3.1;
// How many units a meter is on the floor at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The street lamps: their light, the row of the foot, and how big each one is next to the first.
export const LAMPS = [
  { ...toUnits([694, 364]), foot: toRow(740), size: 1 },
  { ...toUnits([986, 368]), foot: toRow(744), size: 1 },
  { ...toUnits([688.5, 565]), foot: toRow(704), size: 0.42 },
  { ...toUnits([868, 616]), foot: toRow(717), size: 0.42 },
  { ...toUnits([679, 602]), foot: toRow(700), size: 0.3 },
];
// The dial of the clock tower of the Grand Hotel, and how far away it is.
export const DIAL = { ...toUnits([942, 428]), half: 2.75, high: 2.9, wide: 0.6, away: 7.2 };
// The foot and the top of the flag pole on the roof of the hotel.
export const FLAG = { ...toUnits([1062, 306]), foot: toRow(370), away: 6 };
// Where a gull can rest: the place for its feet, how far away it is, and how many units a meter is there.
export const PERCHES = [
  { ...toUnits([521, 137]), away: 4.4, meter: 8.8 },
  { ...toUnits([1246, 327]), away: 4.8, meter: 8.4 },
  { ...toUnits([1390, 351]), away: 4.8, meter: 8.4 },
  { ...toUnits([922, 456]), away: 7.7, meter: 4.8 },
];
