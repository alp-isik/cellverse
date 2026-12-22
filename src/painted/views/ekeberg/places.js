// Where things are in the painting of Oslo from Ekeberg, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// The fjord is one level floor, 62 m under us, that ends on this row.
export const HORIZON = 125.8;
const EYE_METERS = 62;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The lamps along the quay of Sørenga, on the quay of Bispevika and at the road: the light, the row of the ground under it, and how
// big it is. water: the row of the water under it, when it stands at the edge.
const LAMPS = [
  ...[
    [42, 632, 655],
    [150, 626, 652],
    [262, 616, 643],
    [375, 604, 634],
    [490, 594, 621],
    [600, 583, 609],
    [705, 572, 598],
    [812, 562, 588],
  ].map(([x, y, water]) => ({ x, y, foot: y + 9, water, size: 1 })),
  ...[
    [884, 494, 507],
    [1006, 500, 513],
    [1104, 506, 522],
  ].map(([x, y, water]) => ({ x, y, foot: y + 6, water, size: 0.7 })),
  ...[
    [440, 724],
    [560, 706],
    [680, 684],
    [800, 662],
    [905, 638],
    [1030, 606],
    [1160, 588],
    [1240, 566],
    [1292, 538],
  ].map(([x, y]) => ({ x, y, foot: y + 12, water: null, size: 1 })),
];
export const STREET_LAMPS = LAMPS.map(({ x, y, foot, water, size }) => ({
  ...toUnits([x, y]),
  foot: toRow(foot),
  water: water === null ? null : toRow(water),
  size,
}));
export const PERCHES = [
  [180, 640],
  [480, 619],
  [700, 592],
  [935, 574],
].map(toUnits);
// The ski jump of Holmenkollen, and the red light on the mast beside it.
export const SKI_JUMP = toUnits([58, 318]);
export const MAST = toUnits([371, 293]);
// The blue signs on the 2 towers, and the red lights that warn the planes.
export const SIGNS = [
  [842, 331],
  [847, 330.5],
  [852, 330],
  [889, 330],
  [894, 329],
  [899, 328],
].map(toUnits);
export const TOWER_LIGHTS = [
  [868, 323],
  [916, 317],
].map(toUnits);
