// Paris from the closed end of the Avenue de Camoëns: 2 houses of cream stone, a railing with 2 lamps, and the Eiffel Tower behind the
// trees. Places are in units, see engine/grid.js.

import { HORIZON, LAMPS } from "./places.js";

export const camoens = {
  id: "camoens",
  name: "Avenue de Camoëns",
  isWhole: true,
  hasBare: true,
  // The leaves of the chestnuts, before they fall.
  leavesAway: 5.6,
  // A narrow screen shows the part around this column: the tower between the 2 lamps.
  focus: 300,
  horizon: HORIZON,
  // We look to the east-south-east, 107 degrees, and see 74 degrees of it: in March, April and September the sun comes up behind
  // the tower.
  compass: { middle: 107, wide: 74 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.09,
  fogEven: 0.8,
  skyFog: 0.94,
  mist: 0.4,
  // Chestnuts turn yellow and brown.
  autumnRed: 0.35,
  leafShade: 1,
  cloudShade: 0.4,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: LAMPS.map(({ x, foot, size }) => ({ x, y: foot, radius: 120 * size, power: 0.6 })),
  loadLife: () => import("./life.js"),
};
