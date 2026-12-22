// A mountain valley, seen from its floor: a high waterfall and its stream at the left, a green slope with a zigzag path
// up to a hut at the right, and a far snowy peak. Places are in units, see engine/grid.js.

import { WATERFALL } from "../../whole/shaders/stream.js";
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

export const valley = {
  id: "valley",
  title: "Mountain valley",
  isWhole: true,
  getArt,
  // A narrow screen shows the part around this column: the waterfall and the first bends of the path.
  focus: 150,
  water: WATERFALL,
  // The slope runs up from us like a floor with its horizon up here.
  horizon: 23,
  skyRow: 176,
  air: [0.5, 0.8, 0.66, 30],
  fogReach: 0.17,
  skyFog: 0.96,
  // The mist of the morning is in life.js: here it would lie on the steep walls.
  mist: 0,
  // The hut.
  lamps: [{ x: 581, y: 84, radius: 34, power: 0.8 }],
  makeLife,
};
