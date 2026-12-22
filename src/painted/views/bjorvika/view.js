// Oslo from the quay Revierkaia: the Opera over the still water of Bjørvika, with the library, the post tower, the Barcode and the
// Munch museum, and the glass sculpture She Lies. Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON, SHORE_ROW } from "./places.js";

export const bjorvika = {
  id: "bjorvika",
  name: "The Opera in Bjørvika",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the 2 halls of the Opera.
  focus: 290,
  water: RIVER,
  shallow: [0.13, 0.33, 0.43],
  horizon: HORIZON,
  // The far quay is painted nearer than it is: what stands behind it turns over at its foot.
  mirrorRow: SHORE_ROW,
  // We look to the north-east, 61 degrees, and see 62 degrees of it: the sun comes up here from April to August.
  compass: { middle: 61, wide: 62 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.09,
  skyFog: 0.94,
  mist: 0.75,
  hasMistBanks: true,
  autumnRed: 0.3,
  cloudShade: 0.5,
  snowNeedsCold: true,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: [],
  makeLife,
};
