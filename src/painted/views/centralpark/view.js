// New York from the bridge over the Pond in Central Park: the towers of Fifth Avenue and the Plaza Hotel over the trees, and their
// mirror image in the water. Places are in units, see engine/grid.js.

import { HORIZON, LAMPS } from "./places.js";

export const centralpark = {
  id: "centralpark",
  name: "The Pond, Central Park",
  isWhole: true,
  hasBare: true,
  // The trees and the bushes on the shore, before their leaves fall.
  leavesAway: 4.6,
  // A narrow screen shows the part around this column: the towers over the water.
  focus: 350,
  shallow: [0.13, 0.22, 0.2],
  horizon: HORIZON,
  // The towers stand behind the far shore: they turn over at this row.
  mirrorRow: 268,
  // We look to the south, 170 degrees, and see 86 degrees of it: in winter the sun goes low through the whole picture.
  compass: { middle: 170, wide: 86 },
  air: [0.62, 0.48, 0.4, 24],
  fogReach: 0.09,
  fogEven: 0.8,
  skyFog: 0.92,
  mist: 0.6,
  autumnRed: 0.45,
  leafShade: 1,
  cloudShade: 0.5,
  isFreshWater: true,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: LAMPS.map(({ x, foot }) => ({ x, y: foot, radius: 46, power: 0.5 })),
  loadLife: () => import("./life.js"),
};
