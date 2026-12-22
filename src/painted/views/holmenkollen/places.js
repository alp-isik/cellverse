// Where things are in the painting of Holmenkollen, in units (see engine/grid.js).

import { toUnits } from "../../cities/oslo/place.js";

// We are about 50 m over the wood, and the far hills end on this row.
export const HORIZON = 121.7;
// The top of the flag pole on the ski jump, and how far away the tower is.
export const FLAG = { ...toUnits([588, 236]), away: 1.7 };
// The lamps on the 3 masts, how far away each one is, and how big it is next to the first.
export const MASTS = [
  { ...toUnits([358, 538]), away: 4, size: 1 },
  { ...toUnits([575, 526]), away: 2.9, size: 1 },
  { ...toUnits([1153, 547]), away: 3.8, size: 1 },
];
// Where a gull can rest: the upper edges of the lamps.
export const PERCHES = [
  { ...toUnits([350, 526.5]), away: 4 },
  { ...toUnits([1163, 535.5]), away: 3.8 },
];
// What the masts light: the stadium, and both sides of the bowl under the jump.
export const FLOODLIT = [
  { ...toUnits([330, 730]), radius: 92, away: 3.2 },
  { ...toUnits([130, 760]), radius: 74, away: 3 },
  { ...toUnits([680, 700]), radius: 46, away: 4.1 },
  { ...toUnits([1040, 690]), radius: 62, away: 4.1 },
  { ...toUnits([850, 690]), radius: 34, away: 4 },
];
// The wood right below us, where leaves blow past.
export const WOOD = { left: 0, right: 640, top: 230, bottom: 350 };
