// The fjord with the lighthouse, from the top of a high cliff: deep water far below, a white lighthouse on a lonely
// rock, 3 red boathouses, and stairs that go down to them. Places are in units, see engine/grid.js.

import { SEA } from "../../whole/shaders/sea.js";
import { makeLife } from "./life.js";

export const fjord = {
  id: "fjord",
  // The title shows it (see ui/scene-name.js). A real place has the name that people there use. Every other one says what it is.
  name: "A fjord",
  isWhole: true,
  hasBirds: true,
  // The mountains stay white when no snow lies by the water.
  hasHighTops: true,
  // A narrow screen shows the part around this column: the lighthouse and the boathouses.
  focus: 258,
  water: SEA,
  // A painting of a real place says which way it looks, in degrees: compass: { middle: 241, wide: 65 }. Without it, as here, it
  // looks to the noon sun, see getPlaceInPicture in world/sky/sun.js.
  horizon: 33,
  skyStretch: 4,
  // Haze from this depth on, how much, how light the land is at night, and how high the mist stands (see common.js).
  air: [0.45, 0.75, 0.72, 34],
  mist: 0.9,
  lighthouse: { x: 208.3, y: 72, away: 1.5, far: 0.38, seconds: 24 },
  lamps: [
    { x: 208, y: 100, radius: 26, power: 0.5 },
    { x: 392, y: 300, radius: 46, power: 0.9 },
  ],
  makeLife,
};
