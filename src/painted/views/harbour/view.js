// An old stone quay with a big red ship: a warehouse, 3 street lamps, a crane, and a calm basin. Places are in units, see
// engine/grid.js.

import { HARBOUR } from "../../whole/shaders/harbour.js";
import { LAMPS, makeLife } from "./life.js";

export const harbour = {
  id: "harbour",
  name: "A harbour",
  isWhole: true,
  // A far city stands behind the trees of the other shore.
  city: { left: 95, foot: 219, width: 260, away: 44, haze: 0.42, mirror: 0.2 },
  hasBirds: true,
  hasPuppets: true,
  // A narrow screen shows the part around this column: 2 lamps, the crane and the edge of the quay.
  focus: 240,
  water: HARBOUR,
  // The color of the deep water.
  shallow: [0.09, 0.31, 0.42],
  horizon: 219,
  air: [0.5, 0.6, 0.78, 30],
  fogReach: 0.24,
  mist: 0.7,
  lamps: LAMPS.map(({ x, foot, reach }) => ({
    x,
    y: foot - reach * 0.25,
    radius: reach,
    power: 0.9,
  })),
  cloudShade: 0.5,
  makeLife,
};
