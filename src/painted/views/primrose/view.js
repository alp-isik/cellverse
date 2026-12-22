// London from Primrose Hill, over Regent's Park: Canary Wharf, the towers of the City, St Paul's, the Shard, the BT Tower and
// the London Eye, in the order that they have on the map. An old hawthorn stands beside us. Places are in units, see
// engine/grid.js.

import { STREAM_WATER } from "../../whole/shaders/stream.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

export const primrose = {
  id: "primrose",
  name: "Primrose Hill",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  // A narrow screen shows the part around this column: the path, St Paul's and the Shard.
  focus: 290,
  // There is no water in it, but every view names one.
  water: STREAM_WATER,
  horizon: HORIZON,
  // The sun comes up behind the roofs.
  skyRow: 138,
  skyScale: 0.72,
  skyStretch: 1.2,
  // We look to the south-east, 131 degrees from the north, and see 45 degrees of it: in December the sun comes up next to the
  // Shard.
  compass: { middle: 131, wide: 45 },
  air: [0.66, 0.6, 0.72, 40],
  // The towers look out of the mist.
  fogReach: 0.042,
  skyFog: 0.82,
  mist: 0.75,
  hasMistBanks: true,
  // Planes, limes and oaks turn yellow and brown.
  autumnRed: 0.4,
  cloudShade: 0.85,
  // The lights of the city on the clouds at night.
  cityGlow: { left: 60, width: 640 },
  lamps: [
    { x: 230, y: 234, radius: 24, power: 0.5 },
    { x: 264, y: 236, radius: 30, power: 0.65 },
    { x: 364, y: 216, radius: 24, power: 0.5 },
    { x: 524, y: 236, radius: 34, power: 0.7 },
    { x: 626, y: 238, radius: 34, power: 0.7 },
  ],
  makeLife,
};
