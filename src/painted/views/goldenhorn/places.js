// Where things are in the painting of the Golden Horn, in units (see engine/grid.js).

import { toRow, toUnits } from "../../cities/sheet.js";

// The water is one level floor, 8 m under us, that ends on this row.
export const HORIZON = 238.3;
const EYE_METERS = 8;
// How many units a meter is on the water at a row.
export const getMeter = (row) => (row - HORIZON) / EYE_METERS;

// The row of the water at the quay.
export const SHORE_ROW = toRow(724);
// The gallery of the Beyazıt Tower, where its light is the strongest.
export const TOWER = { ...toUnits([71, 330]), away: 13.4 };
// The columns of the light that the pier house and the long inn throw on the water.
export const HALL_STREAKS = [152, 180, 208, 236, 264, 288];
// The roof of the pier house and the decks of 2 boats: the place for the feet of a gull, and the row where the thing stands.
export const PERCHES = [
  { ...toUnits([352, 662]), foot: SHORE_ROW },
  { ...toUnits([610, 662]), foot: SHORE_ROW },
  { ...toUnits([1130, 658]), foot: SHORE_ROW },
  { ...toUnits([1372, 661]), foot: SHORE_ROW },
];
