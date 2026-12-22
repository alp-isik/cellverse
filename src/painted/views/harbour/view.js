// An old stone quay with a big red ship: a warehouse, 3 street lamps, a crane, and a calm basin. Places are in units, see
// engine/grid.js.

import { HARBOUR } from "../../whole/shaders/harbour.js";
import { LAMPS, makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
  };
}

export const harbour = {
  id: "harbour",
  title: "Harbour quay",
  isWhole: true,
  getArt,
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
