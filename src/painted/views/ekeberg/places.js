// Where things are in the painting of Oslo from Ekeberg, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";
import lamps from "./lamps.json";

// The fjord is one level floor, 62 m under us, that ends on this row.
export const HORIZON = 125.8;
const EYE_METERS = 62;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The lamps along the quay of Sørenga, on the quay of Bispevika and at the road: the column and the rows of the foot and the top on
// the painted sheet. water: the row of the water under a lamp that stands at its edge. tools/painted/far_lamps.py draws the posts.
export const STREET_LAMPS = lamps.map(({ x, foot, top, water }) => ({
  ...toUnits([x + 1, top + 1]),
  foot: toRow(foot),
  water: water === null ? null : toRow(water),
  // The far ones are smaller.
  size: foot > 540 ? 1 : 0.7,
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
