// Where things are in the painting of the Harbour Bridge, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/sheet.js";
import lamps from "./lamps.json";

// The water is one level floor that ends on this row. We stand on the sea wall, with our eyes 3.5 m over it.
export const HORIZON = 217.5;
const EYE_METERS = 3.5;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The row of the water at the feet of the bridge, and how far away the bridge is painted.
export const SHORE_ROW = toRow(611);
export const BRIDGE_AWAY = 20;
// The lamps along the road over the bridge. tools/painted/far_lamps.py draws their posts.
export const ROAD_LAMPS = lamps.map(({ x, top }) => toUnits([x + 0.5, top + 1.5]));
// The columns of the lights that shine on the water: how wide each one is, and how bright.
export const STREAKS = [
  { x: 70, wide: 10, light: 0.6 },
  { x: 86, wide: 8, light: 0.4 },
  { x: 551, wide: 8, light: 0.4 },
  { x: 566, wide: 10, light: 0.6 },
  { x: 18, wide: 3, light: 0.25 },
  { x: 38, wide: 3, light: 0.25 },
  { x: 139, wide: 4, light: 0.25 },
  { x: 422, wide: 6, light: 0.3 },
  { x: 440, wide: 9, light: 0.4 },
  { x: 463, wide: 7, light: 0.35 },
  { x: 589, wide: 4, light: 0.25 },
  { x: 610, wide: 4, light: 0.25 },
  { x: 630, wide: 4, light: 0.25 },
];
