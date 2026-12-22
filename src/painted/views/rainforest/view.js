// The rainforest, seen from the top deck of an observation tower: a sea of treetops up to the horizon, a river that winds
// through it, and one giant kapok tree that stands over all of them. When it rains less, the river falls, sandbanks come
// out of the water and some trees bloom. Places are in units, see engine/grid.js.

import { POND } from "../../whole/shaders/pond.js";
import { makeLife } from "./life.js";

export const rainforest = {
  id: "rainforest",
  name: "A rainforest",
  isWhole: true,
  hasBare: true,
  // High and low water, from the rain of the place (see painted-state.js).
  followsRiver: true,
  // A narrow screen shows the part around this column: the kapok and the river.
  focus: 400,
  water: POND,
  horizon: 121,
  // A big city stands on the horizon, behind the forest.
  city: { left: 110, foot: 128, width: 250, away: 40, haze: 0.55 },
  air: [0.5, 0.75, 0.7, 30],
  fogReach: 0.24,
  skyFog: 0.96,
  // The mist of the forest is in life.js: here it would lie on the crowns in bars.
  mist: 0,
  lamps: [{ x: 143, y: 197, radius: 22, power: 0.7 }],
  cloudShade: 0.8,
  makeLife,
};
