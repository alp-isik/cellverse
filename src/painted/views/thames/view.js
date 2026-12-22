// London: the Thames at Westminster, from the river path at County Hall. Westminster Bridge with its 7 arches (the first one
// lies beyond the left edge), the Houses of Parliament, Big Ben and Portcullis House, under a big plane tree. Places are in
// units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON, RIVER as RIVER_LEVEL } from "./places.js";

export const thames = {
  id: "thames",
  name: "The Thames at Westminster",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: Big Ben, the end of the bridge and a lamp.
  focus: 372,
  water: RIVER,
  waterLevel: RIVER_LEVEL,
  // The grey brown of the river: it carries mud with each tide.
  shallow: [0.35, 0.355, 0.3],
  horizon: HORIZON,
  // The sun goes down behind the roofs.
  skyRow: 200,
  skyScale: 0.9,
  // We look to the south-west, 241 degrees from the north, and see 65 degrees of it: the sun stands where it really is.
  compass: { middle: 241, wide: 65 },
  air: [0.62, 0.5, 0.8, 34],
  fogReach: 0.085,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  // Planes turn yellow and brown.
  autumnRed: 0.4,
  cloudShade: 0.5,
  // The lights of the city on the clouds at night.
  cityGlow: { left: 0, width: 900 },
  lamps: [
    { x: 45, y: 262, radius: 84, power: 0.5 },
    { x: 288, y: 296, radius: 112, power: 0.95 },
    { x: 150, y: 206, radius: 90, power: 0.4 },
    { x: 300, y: 212, radius: 90, power: 0.36 },
    { x: 540, y: 212, radius: 90, power: 0.34 },
  ],
  makeLife,
};
