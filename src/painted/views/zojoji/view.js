// Tokyo from the court of the temple Zojo-ji: its great hall with 2 roofs, and Tokyo Tower behind it. Places are in units, see
// engine/grid.js.

import { HORIZON } from "./places.js";

export const zojoji = {
  id: "zojoji",
  name: "Zojo-ji",
  isWhole: true,
  hasBare: true,
  // The leaves of the cherries, before they fall.
  leavesAway: 2.6,
  // A narrow screen shows the part around this column: the great hall and the tower.
  focus: 318,
  horizon: HORIZON,
  // We look to the west-north-west, 283 degrees, and see 84 degrees of it: the sun goes down here all year, in June right of the
  // tower and in March behind the hall.
  compass: { middle: 283, wide: 84 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.09,
  fogEven: 0.8,
  skyFog: 0.94,
  mist: 0.4,
  // Cherry trees turn orange and red.
  autumnRed: 0.8,
  leafShade: 1,
  cloudShade: 0.4,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: [],
  loadLife: () => import("./life.js"),
};
