// The high dry land at 4000 meters, as around La Paz, Cusco, Lhasa or Leh: a giant ice mountain and hills with stripes of
// minerals over a turquoise salt lake, a round corral of field stones, and an old cairn on the pass. It is green after the
// rains, and bare most of the year. Places are in units, see engine/grid.js.

import { POND } from "../../whole/shaders/pond.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

export const highland = {
  id: "highland",
  name: "A high salt lake",
  isWhole: true,
  hasBare: true,
  // Green, bare earth, snow and ice follow the rain and the warmth of each month (see getHighLandYear in season-stage.js).
  isHighLand: true,
  // The ice mountain stays white when no snow lies by the lake.
  hasHighTops: true,
  // A narrow screen shows the part around this column: the top of the ice mountain, the lake and the path.
  focus: 440,
  water: POND,
  horizon: HORIZON,
  // A big city lies on the plain behind the lake.
  city: { left: 20, foot: 165, width: 190, away: 34, haze: 0.5, mirror: 0.35 },
  // Thin dry air: the far mountains are nearly as clear as the near ones.
  air: [0.62, 0.5, 0.7, 20],
  fogReach: 0.16,
  skyFog: 0.9,
  mist: 0.35,
  lamps: [],
  cloudShade: 1,
  makeLife,
};
