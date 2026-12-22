// The hot desert, as around Siwa, Liwa or Ubari: one giant dune with a knife-sharp crest, and at its foot an oasis with a
// pool, date palms and small gardens. It looks nearly the same all year. Places are in units, see engine/grid.js.

import { HARBOUR } from "../../whole/shaders/harbour.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const desert = {
  id: "desert",
  title: "Oasis",
  isWhole: true,
  getArt,
  // No tree loses its leaves here, and the pool never freezes.
  isWarmAllYear: true,
  // A narrow screen shows the part around this column: the crest of the dune, the pool and the first palms.
  focus: 330,
  // The pool is a calm mirror, like the basin of a harbour.
  water: HARBOUR,
  shallow: [0.02, 0.43, 0.46],
  horizon: 163,
  // A big city stands on the plain behind the palms, on this row.
  city: { x: 520, row: 167, scale: 0.66, away: 42, haze: 0.58 },
  air: [0.62, 0.5, 0.7, 20],
  fogReach: 0.16,
  skyFog: 0.92,
  mist: 0.15,
  // The lamp over the door of the house.
  lamps: [{ x: 491, y: 188, radius: 60, power: 0.75 }],
  cloudShade: 0.3,
  makeLife,
};
