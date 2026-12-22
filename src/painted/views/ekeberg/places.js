// Where things are in the painting of Oslo from Ekeberg, in units (see engine/grid.js).

import { toUnits } from "../../cities/oslo/place.js";

// The fjord is one level floor, 62 m under us, that ends on this row.
export const HORIZON = 125.8;
const EYE_METERS = 62;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The edge of the pier Sørenga in the water, from left to right.
export const PIER_FOOT = [
  [0, 648],
  [440, 640],
  [800, 596],
  [1136, 547],
].map(toUnits);
// The lamps along the pier and on the quay of Bispevika: the light, and the row of the water under it.
export const QUAY_LAMPS = [
  ...[
    [70, 630],
    [225, 628],
    [380, 626],
    [520, 612],
    [655, 596],
    [790, 578],
    [925, 558],
    [1060, 538],
  ].map((at) => ({ ...toUnits(at), water: getPierRow(at[0] / 2.4) + 0.8, size: 1 })),
  ...[1090, 1180, 1270, 1350].map((x) => ({ ...toUnits([x, 504]), water: 183.5, size: 0.7 })),
];

// The row of the water at the pier.
export function getPierRow(x) {
  const next = Math.max(
    1,
    PIER_FOOT.findIndex((place) => place.x >= x),
  );
  const [from, to] = [PIER_FOOT[next - 1], PIER_FOOT[next]];
  return from.y + ((to.y - from.y) * (x - from.x)) / (to.x - from.x);
}

// The lamps along the far quay, which are single dots from here (QUAY_LAMPS in tools/painted/ekeberg_windows.py).
export const FAR_LAMPS = Array.from({ length: 12 }, (_, i) => ({
  ...toUnits([8 + 26 * i, 447]),
  foot: 159.8,
}));
// The blue signs on the 2 towers.
export const SIGNS = [
  [923, 336],
  [928, 335],
  [933, 334],
  [975, 331],
  [980, 330],
  [985, 329],
].map(toUnits);
export const TOWER_LIGHTS = [
  [949, 325],
  [1009, 315],
].map(toUnits);
