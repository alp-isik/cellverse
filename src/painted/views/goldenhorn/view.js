// Istanbul from the Galata Bridge: the water of the Golden Horn, and the hill of the old city with the Süleymaniye Mosque and the
// Beyazıt Tower. Places are in units, see engine/grid.js.

import { HORIZON, SHORE_ROW } from "./places.js";

export const goldenhorn = {
  id: "goldenhorn",
  name: "The Golden Horn",
  isWhole: true,
  hasBare: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the Süleymaniye with its minarets.
  focus: 436,
  shallow: [0.1, 0.33, 0.42],
  horizon: HORIZON,
  // The quay is painted nearer than the horizon: what stands behind it turns over at its foot.
  mirrorRow: SHORE_ROW,
  // We look to the south-west, 231 degrees, and see only 28 degrees of it: the sun goes down behind the mosque from November to
  // January.
  compass: { middle: 231, wide: 28 },
  air: [0.68, 0.4, 0.34, 30],
  // How far away the big tree at the shore is while it has leaves (see litLeaf in kinds.js).
  leavesAway: 5.1,
  fogReach: 0.09,
  fogEven: 0.8,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  autumnRed: 0.2,
  cloudShade: 0.5,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: [],
  loadLife: () => import("./life.js"),
};
