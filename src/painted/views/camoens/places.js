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

// The Eiffel Tower: how far away it stands, in bottoms.
export const TOWER_AWAY = 45;
// Its outline on the painted sheet, from its cabin down to the tops of the trees: half its width at some rows, and half the gap between
// its legs.
const TOWER = [
  { y: 180, half: 10, inner: 0 },
  { y: 222, half: 12, inner: 0 },
  { y: 350, half: 18, inner: 0 },
  { y: 481, half: 34, inner: 0 },
  { y: 482, half: 50, inner: 0 },
  { y: 497, half: 48, inner: 0 },
  { y: 516, half: 46, inner: 15 },
  { y: 590, half: 64, inner: 23 },
];
export const TOWER_ROWS = TOWER.map(({ y, half, inner }) => ({
  x: toUnits([702, 0]).x,
  y: toRow(y),
  half: toUnits([half, 0]).x,
  inner: toUnits([inner, 0]).x,
}));
