// Where things are in the painting of the lighthouse Dyna, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/oslo/place.js";

// We sit in a boat, with our eyes 4.9 m over the fjord. The house stands 90 m away.
export const HORIZON = 188.3;
const EYE_METERS = 4.9;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The foot of the far shore, and of the rock with the lighthouse.
export const SHORE_ROW = toRow(538);
export const ROCK_ROW = toRow(619);
export const LANTERN = toUnits([776, 530]);
// The top and the foot of the flag pole.
export const POLE = { ...toUnits([1193, 322]), foot: toRow(545) };
// The houses on the far shore with a light in the window: the column of its image in the water.
export const FAR_HOUSES = [589, 1125, 1250, 1410].map((x) => toUnits([x, 0]).x);
// The place for the feet of a gull, and the row where the thing stands.
export const PERCHES = [
  { ...toUnits([590, 540]), foot: ROCK_ROW },
  { ...toUnits([860, 404]), foot: ROCK_ROW },
  { ...toUnits([1110, 543]), foot: ROCK_ROW },
  { ...toUnits([1380, 569]), foot: ROCK_ROW },
  { ...toUnits([474, 616]), foot: ROCK_ROW },
];
