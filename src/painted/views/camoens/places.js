// Where things are in the painting of the Avenue de Camoëns, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/sheet.js";

// The street is a level floor that ends on this row.
export const HORIZON = 238.3;

// The 2 lamps on the railing: their light, the row of the ground under it, how far away each one is, and how big it is next to the
// right one.
export const LAMPS = [
  { ...toUnits([1100, 350]), foot: toRow(797), away: 2.2, size: 1 },
  { ...toUnits([292, 408]), foot: toRow(772), away: 2.6, size: 0.8 },
];
