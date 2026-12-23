// Where things are in the painting of Bjørvika, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";
import lamps from "./lamps.json";

// The water and the quay count as one level floor, 6 m under us, that ends on this row.
export const HORIZON = 200.8;
const EYE_METERS = 6;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The row of the water at the Opera and at the quays beside it.
export const SHORE_ROW = toRow(619);
// The lamps on the quays beside the Opera. tools/painted/far_lamps.py draws their posts.
export const LAMPS = lamps.map(({ x, foot, top }) => ({
  ...toUnits([x + 0.5, top + 1]),
  foot: toRow(foot),
}));
// The light of the 2 halls falls on the marble before them: the column on the sheet, its row and how far it reaches, in units.
export const HALL_LIGHT = [
  [530, 606, 26],
  [620, 612, 26],
  [710, 614, 30],
  [800, 614, 30],
].map(([x, y, reach]) => ({ ...toUnits([x, y]), reach }));
// The columns of the light that the 2 halls throw on the water.
export const HALL_STREAKS = [212, 240, 268, 296, 324, 350];
// The timber edge of the quay, the bollard, the tip of the glass sculpture She Lies and the roof of the Opera: the place for the
// feet of a gull, and the row where the thing stands.
export const PERCHES = [
  { ...toUnits([1372, 829]), foot: toRow(918) },
  { ...toUnits([610, 867]), foot: toRow(880) },
  { ...toUnits([1062, 550]), foot: toRow(625) },
  { ...toUnits([1080, 880]), foot: toRow(893) },
];
