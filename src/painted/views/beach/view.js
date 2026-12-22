// A wide beach, seen from the shallow surf: waves run in, wash back, and leave wet sand that mirrors the sky.
// Places are in units, see engine/grid.js.

import { SURF } from "../../whole/shaders/surf.js";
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

export const beach = {
  id: "beach",
  title: "Sea beach",
  isWhole: true,
  getArt,
  // A narrow screen shows the part around this column: the edge of the water, where people stand.
  focus: 478,
  water: SURF,
  // The painted colors of the wet sand and of shallow water, for the waves.
  sand: [0.7, 0.6, 0.6],
  shallow: [0.27, 0.7, 0.72],
  horizon: 207.5,
  air: [0.5, 0.6, 0.72, 26],
  // How fast fog hides what is farther away.
  fogReach: 0.34,
  mist: 0.7,
  lamps: [],
  // How dark the shadows of clouds are.
  cloudShade: 0.3,
  makeLife,
};
