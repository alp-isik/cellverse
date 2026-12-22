// The hot desert, as around Siwa, Liwa or Ubari: one giant dune with a knife-sharp crest, and at its foot an oasis with a
// pool, date palms and small gardens. It looks nearly the same all year. Places are in units, see engine/grid.js.

import { HARBOUR } from "../../whole/shaders/harbour.js";
import { makeLife } from "./life.js";

export const desert = {
  id: "desert",
  name: "An oasis",
  isWhole: true,
  hasWalkers: true,
  // No tree loses its leaves here, and the pool never freezes.
  isWarmAllYear: true,
  // A narrow screen shows the part around this column: the crest of the dune, the pool and the first palms.
  focus: 330,
  // The pool is a calm mirror, like the basin of a harbour.
  water: HARBOUR,
  shallow: [0.02, 0.43, 0.46],
  horizon: 163,
  // A big city stands on the plain behind the palms, on this row.
  city: { left: 440, foot: 168, width: 230, away: 42, haze: 0.4 },
  air: [0.62, 0.5, 0.7, 20],
  fogReach: 0.16,
  skyFog: 0.92,
  mist: 0.15,
  // The lamp over the door of the house.
  lamps: [{ x: 491, y: 188, radius: 60, power: 0.75 }],
  cloudShade: 0.3,
  makeLife,
};
