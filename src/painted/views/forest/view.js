// Deep in an old forest: a hanging bridge between two giant trees, over a gorge with a stream. There is no sky and no
// horizon. Places are in units, see engine/grid.js.

import { STREAM_WATER } from "../../whole/shaders/stream.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const forest = {
  id: "forest",
  title: "Forest",
  isWhole: true,
  getArt,
  // A narrow screen shows the part around this column: the bridge, with the owl or the stream.
  focus: 330,
  water: STREAM_WATER,
  // The floor of the gorge runs up to this row.
  horizon: 262,
  air: [0.4, 0.6, 0.7, 60],
  // How fast fog hides what is farther away.
  fogReach: 0.2,
  mist: 0.7,
  lamps: [
    { x: 162, y: 168, radius: 66, power: 0.9 },
    { x: 541.5, y: 168, radius: 66, power: 0.9 },
  ],
  // How dark the shadows of clouds are.
  cloudShade: 0,
  makeLife,
};
