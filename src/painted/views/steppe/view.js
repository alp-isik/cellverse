// The steppe, as around Konya, Astana or Ulaanbaatar: a huge sky over an endless plain, with an old stone fountain, one
// lone tree, a line of poles beside a dirt road, and a railway. It is green for a short time in spring, then gold, and
// white in winter. Places are in units, see engine/grid.js.

import { FOUNTAIN } from "../../whole/shaders/fountain.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    // The same place in late autumn: gold grass and a bare tree.
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const steppe = {
  id: "steppe",
  title: "Steppe",
  isWhole: true,
  getArt,
  // Green, gold and snow follow the warmth and the rain of each month (see getSteppeYear in season-stage.js).
  isSteppe: true,
  // A narrow screen shows the part around this column: the lone tree, the road and the poles.
  focus: 330,
  water: FOUNTAIN,
  horizon: 257,
  // A big city lies on the plain before the far mountain.
  city: { x: 62, row: 262, scale: 0.34, away: 34, haze: 0.55 },
  air: [0.6, 0.62, 0.7, 22],
  fogReach: 0.2,
  skyFog: 0.92,
  mist: 0.5,
  lamps: [],
  cloudShade: 1,
  makeLife,
};
