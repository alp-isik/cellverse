// Where things are in the painting of the Pond, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/sheet.js";

// The bridge is 6.5 m over the water, which ends on this row.
export const HORIZON = 259.2;
// Rows of water at a place are this many units high for 1 m that stands there.
export const getMeter = (row) => (row - HORIZON) / 6.5;

// The 3 lamps on the path: their light, the row of the ground under it and how far away each one is.
export const LAMPS = [
  { ...toUnits([590, 704]), foot: toRow(757), away: 4.2 },
  { ...toUnits([752, 708]), foot: toRow(753), away: 4.5 },
  { ...toUnits([1010, 710]), foot: toRow(740), away: 6 },
];
// The open water where the ducks swim.
export const DUCK_WATER = { left: 372, right: 470, near: 334, far: 300 };
