// The falls of the river Akerselva in Oslo, from the low bank under them: an old brick mill and a log house with a grass roof at the left,
// a wooden bridge over the edge, and the small red house of Honse-Lovisa at the right. Places are in units, see engine/grid.js.

import { makeLife } from "./life.js";
import { FALLS } from "./water.js";

export const akerselva = {
  id: "akerselva",
  name: "The falls of the Akerselva",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  // A narrow screen shows the part around this column: the middle fall and the bridge.
  focus: 318,
  water: FALLS,
  shallow: [0.07, 0.12, 0.11],
  horizon: 255,
  // The foot of the falls: what stands behind it turns over there.
  mirrorRow: 289.2,
  // We look up the river to the north, 358 degrees, and see 80 degrees of it. The sun is behind us.
  compass: { middle: 358, wide: 80 },
  air: [0.62, 0.45, 0.34, 24],
  fogReach: 0.12,
  skyFog: 0.92,
  mist: 0.6,
  autumnRed: 0.3,
  cloudShade: 0.5,
  snowNeedsCold: true,
  isFreshWater: true,
  lamps: [],
  cityGlow: { left: -60, width: 760 },
  makeLife,
};
