// Where things are in the painting of Damstredet, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// The street is a level floor that ends on this row.
export const HORIZON = 184.2;

// The street lamps: their light, the row of the ground under it, how far away each one is, and how big it is next to the first.
export const LAMPS = [
  { ...toUnits([1263, 360]), foot: toRow(838), away: 1.22, size: 1 },
  { ...toUnits([641, 481]), foot: toRow(742), away: 3.1, size: 0.6 },
  { ...toUnits([1119, 480]), foot: toRow(812), away: 1.75, size: 0.6 },
];
// The chimneys that smoke: the middle of the mouth, how far away, and how big the smoke is.
export const CHIMNEYS = [
  { ...toUnits([400, 192]), away: 2.5, size: 1 },
  { ...toUnits([1106, 312]), away: 2.2, size: 0.9 },
  { ...toUnits([669, 516]), away: 5.4, size: 0.45 },
];
