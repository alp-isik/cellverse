// The fjord with the lighthouse, from the top of a high cliff: deep water far below, a white lighthouse on a lonely
// rock, 3 red boathouses, and stairs that go down to them. Places are in units, see engine/grid.js.

import { SEA } from "../../whole/shaders/sea.js";
import { makeLife } from "./life.js";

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

export const fjord = {
  id: "fjord",
  title: "Fjord",
  isWhole: true,
  getArt,
  // A narrow screen shows the part around this column: the lighthouse and the boathouses.
  focus: 258,
  water: SEA,
  horizon: 33,
  skyStretch: 4,
  // Haze from this depth on, how much, how light the land is at night, and how high the mist stands (see common.js).
  air: [0.45, 0.75, 0.72, 34],
  mist: 0.9,
  lighthouse: { x: 208.3, y: 72, away: 1.5, far: 0.38, seconds: 24 },
  lamps: [
    { x: 208, y: 100, radius: 26, power: 0.5 },
    { x: 392, y: 300, radius: 46, power: 0.9 },
  ],
  makeLife,
};
