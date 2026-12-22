// Oslo in the street Damstredet: old wooden houses with a garden, cobbles, and 3 lamps. Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON, LAMPS } from "./places.js";

export const damstredet = {
  id: "damstredet",
  name: "Damstredet",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  // A narrow screen shows the part around this column: the street between the houses.
  focus: 330,
  // There is no water, only stones that get wet.
  water: RIVER,
  horizon: HORIZON,
  // We look to the east-north-east, 62 degrees, and see 66 degrees of it: from March to September the sun comes up here.
  compass: { middle: 62, wide: 66 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.05,
  skyFog: 0.94,
  mist: 0.4,
  // Maples and lilacs turn yellow.
  autumnRed: 0.4,
  cloudShade: 0.4,
  snowNeedsCold: true,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: LAMPS.map(({ x, foot, size }) => ({ x, y: foot, radius: 120 * size, power: 0.6 })),
  makeLife,
};
