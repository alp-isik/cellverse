// Sydney from the sea wall at Blues Point: the Harbour Bridge over the harbour, and the Opera House far behind it, under the road.
// Places are in units, see engine/grid.js.

import { HORIZON, SHORE_ROW } from "./places.js";

export const bluespoint = {
  id: "bluespoint",
  name: "The Harbour Bridge",
  isWhole: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the right foot of the arch and its tower, with the Opera House beside it.
  focus: 495,
  shallow: [0.1, 0.31, 0.46],
  horizon: HORIZON,
  mirrorRow: SHORE_ROW,
  // We look to the east-south-east, 118 degrees, and see 56 degrees of it: in December the sun comes up right behind the arch.
  compass: { middle: 118, wide: 56 },
  air: [0.62, 0.42, 0.3, 30],
  fogReach: 0.055,
  fogEven: 0.8,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  cloudShade: 0.5,
  // The lights of the city on the clouds at night.
  cityGlow: { left: 0, width: 900 },
  lamps: [],
  loadLife: () => import("./life.js"),
};
