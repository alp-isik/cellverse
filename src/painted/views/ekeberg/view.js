// Oslo from the slope of Ekeberg, 62 m over the fjord: the pier Sørenga, the Opera, the Munch museum, the Plaza tower and the
// Barcode, each where it stands on the map, before the wooded hills and the ski jump. An old pine stands beside us.
// Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

export const ekeberg = {
  id: "ekeberg",
  name: "The view from Ekeberg",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the Opera, the Munch museum and the Plaza tower.
  focus: 330,
  water: RIVER,
  // The dark green blue of the fjord.
  shallow: [0.13, 0.34, 0.44],
  horizon: HORIZON,
  // We look to the north, 349 degrees, and see 50 degrees of it: the sun comes into the picture only around midnight in June,
  // behind the hills.
  compass: { middle: 349, wide: 50 },
  // Without a moon the wood is nearly black: only what has a lamp near it is light.
  air: [0.62, 0.42, 0.3, 30],
  fogReach: 0.17,
  skyFog: 0.92,
  mist: 0.7,
  hasMistBanks: true,
  // Birches, aspens and oaks turn yellow.
  autumnRed: 0.35,
  // The snow lies only in the cold months, and not in April.
  snowNeedsCold: true,
  cloudShade: 0.7,
  lamps: [],
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  makeLife,
};
