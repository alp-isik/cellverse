// The savanna, seen from the shade of a giant old acacia: a wide plain with a water hole, a track and a rock hill far away.
// It is green after the rains, and gold in the dry season. Places are in units, see engine/grid.js.

import { POND } from "../../whole/shaders/pond.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    // The same place in the dry season.
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
  };
}

export const savanna = {
  id: "savanna",
  title: "Savanna",
  isWhole: true,
  getArt,
  // A wet and a dry season, from the rain of the place (see painted-state.js).
  followsRain: true,
  // A narrow screen shows the part around this column: who sits under the tree, and the water hole.
  focus: 290,
  water: POND,
  horizon: 230,
  // A big city stands on the horizon, on this row.
  city: { x: 296, row: 231, scale: 0.72, away: 44, haze: 0.5 },
  air: [0.45, 0.6, 0.72, 26],
  fogReach: 0.16,
  skyFog: 0.9,
  mist: 0.45,
  lamps: [],
  cloudShade: 0.8,
  makeLife,
};
