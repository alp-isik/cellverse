// The lighthouse Dyna in the Oslo fjord, a white wooden house on a rock, from a boat south-east of it. Behind it lie the shore of
// Bygdøy and the hills of Bærum. Places are in units, see engine/grid.js.

import { makeLife } from "./life.js";
import { HORIZON, LANTERN, SHORE_ROW } from "./places.js";
import { OPEN_FJORD } from "./water.js";

export const dyna = {
  id: "dyna",
  name: "Dyna lighthouse",
  isWhole: true,
  hasBare: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the lantern room and the house.
  focus: 352,
  water: OPEN_FJORD,
  shallow: [0.11, 0.28, 0.35],
  horizon: HORIZON,
  // The far shore: what stands behind it turns over at its foot.
  mirrorRow: SHORE_ROW,
  // We look to the north-west, 296 degrees, and see 50 degrees of it: the sun goes down here from April to August.
  compass: { middle: 296, wide: 50 },
  air: [0.62, 0.45, 0.36, 26],
  fogReach: 0.11,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  autumnRed: 0.3,
  cloudShade: 0.6,
  snowNeedsCold: true,
  lamps: [{ x: LANTERN.x, y: LANTERN.y, radius: 34, power: 0.45 }],
  makeLife,
};
