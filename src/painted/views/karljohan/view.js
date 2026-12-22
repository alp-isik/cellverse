// Oslo from the crossing beside the Parliament: up the main street Karl Johans gate, past the limes of the park and the clock tower
// of the Grand Hotel, to the Royal Palace on its hill. Places are in units, see engine/grid.js.

import { RIVER } from "../../whole/shaders/river.js";
import { makeLife } from "./life.js";
import { HORIZON, LAMPS } from "./places.js";

export const karljohan = {
  id: "karljohan",
  name: "Karl Johans gate",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  hasBirds: true,
  // A narrow screen shows the part around this column: the palace at the end of the street, and the clock tower.
  focus: 345,
  // There is no water, only stones that get wet.
  water: RIVER,
  horizon: HORIZON,
  // We look to the west-north-west, 300 degrees, and see 60 degrees of it: from March to September the sun goes down here.
  compass: { middle: 300, wide: 60 },
  air: [0.68, 0.4, 0.34, 30],
  fogReach: 0.09,
  skyFog: 0.94,
  mist: 0.5,
  hasMistBanks: true,
  // Limes turn yellow.
  autumnRed: 0.1,
  cloudShade: 0.4,
  snowNeedsCold: true,
  // The lights of the city on the clouds at night.
  cityGlow: { left: -60, width: 760 },
  lamps: [
    ...LAMPS.slice(0, 4).map(({ x, foot, size }) => ({
      x,
      y: foot + 4 * size,
      radius: 110 * size,
      power: 0.6,
    })),
    // The light of the shops falls out on the pavement.
    { x: 522, y: 266, radius: 80, power: 0.5 },
    { x: 628, y: 280, radius: 60, power: 0.6 },
  ],
  makeLife,
};
