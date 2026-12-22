// The high dry land at 4000 meters, as around La Paz, Cusco, Lhasa or Leh: a giant ice mountain and hills with stripes of
// minerals over a turquoise salt lake, a round corral of field stones, and an old cairn on the pass. It is green after the
// rains, and bare most of the year. Places are in units, see engine/grid.js.

import { POND } from "../../whole/shaders/pond.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    // The same place at the end of the dry season.
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const highland = {
  id: "highland",
  title: "High dry land",
  isWhole: true,
  getArt,
  // Green, bare earth, snow and ice follow the rain and the warmth of each month (see getHighLandYear in season-stage.js).
  isHighLand: true,
  // A narrow screen shows the part around this column: the top of the ice mountain, the lake and the path.
  focus: 440,
  water: POND,
  horizon: HORIZON,
  // A big city lies on the plain behind the lake.
  city: { x: 118, row: 165, scale: 0.3, away: 34, haze: 0.5 },
  // Thin dry air: the far mountains are nearly as clear as the near ones.
  air: [0.62, 0.5, 0.7, 20],
  fogReach: 0.16,
  skyFog: 0.9,
  mist: 0.35,
  lamps: [],
  cloudShade: 1,
  makeLife,
};
