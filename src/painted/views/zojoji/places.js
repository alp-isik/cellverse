// Where things are in the painting of Zojo-ji, in units (see engine/grid.js).

import { toUnits } from "../../cities/sheet.js";

// The court is a level floor that ends on this row.
export const HORIZON = 326.7;

// Tokyo Tower stands so far away, in bottoms.
export const TOWER_AWAY = 24;
// The red lights that warn the planes: on the mast of the tower, and on the corners of the high houses beside it.
export const TOWER_LIGHTS = [
  { ...toUnits([884, 123]), away: 24 },
  { ...toUnits([884, 190]), away: 24 },
  { ...toUnits([873, 283]), away: 24 },
  { ...toUnits([898, 283]), away: 24 },
  { ...toUnits([943, 538]), away: 53 },
  { ...toUnits([985, 538]), away: 53 },
  { ...toUnits([1039, 643]), away: 58 },
  { ...toUnits([1090, 640]), away: 58 },
];
