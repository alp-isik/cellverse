// Oslo from the air behind the ski jump of Holmenkollen, 416 m over the sea: the jump, the ski stadium and the old wooden chapel in the
// wood, and below them the city and the fjord. Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

export const holmenkollen = {
  id: "holmenkollen",
  name: "Holmenkollen",
  isWhole: true,
  hasBare: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the tower of the jump.
  focus: 275,
  water: RIVER,
  // The fjord far below us is as blue as the air before it.
  shallow: [0.22, 0.47, 0.64],
  horizon: HORIZON,
  // We look to the east-south-east, 114 degrees, and see 74 degrees of it: from September to March the sun comes up here.
  compass: { middle: 114, wide: 74 },
  // Without a moon the wood is nearly black: only what has a lamp near it is light.
  air: [0.62, 0.42, 0.3, 30],
  fogReach: 0.17,
  skyFog: 0.92,
  mist: 0.8,
  hasMistBanks: true,
  // Birches turn yellow.
  autumnRed: 0.1,
  // The snow lies only in the cold months, and not in April.
  snowNeedsCold: true,
  cloudShade: 0.7,
  lamps: [],
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  makeLife,
};
