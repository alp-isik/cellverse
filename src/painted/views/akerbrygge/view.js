// Oslo from the wooden steps of Aker Brygge: brick houses and the old shipyard hall, the lighthouse and the clock tower, floating
// saunas on their docks, and over the water the City Hall and the rampart of Akershus. Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { FAR_ROW, HORIZON, POLES } from "./places.js";

export const akerbrygge = {
  id: "akerbrygge",
  name: "Aker Brygge",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the lighthouse, the City Hall and the clock tower.
  focus: 236,
  water: RIVER,
  shallow: [0.13, 0.31, 0.39],
  horizon: HORIZON,
  // The far quays are painted nearer than they are: what stands behind them turns over at their foot.
  mirrorRow: FAR_ROW,
  // We look to the north-east, 64 degrees, and see 76 degrees of it: the sun comes up here from April to September.
  compass: { middle: 64, wide: 76 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.09,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  autumnRed: 0.4,
  cloudShade: 0.5,
  snowNeedsCold: true,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: [
    ...POLES.map(({ heads, foot, size }) => ({
      x: heads[0].x + 4 * size,
      y: foot - 6 * size,
      radius: 104 * size,
      power: 0.62,
    })),
    // The light of the restaurants falls out on the stones.
    { x: 26, y: 212, radius: 50, power: 0.4 },
    { x: 104, y: 200, radius: 36, power: 0.32 },
  ],
  makeLife,
};
