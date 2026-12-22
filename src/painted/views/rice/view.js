// Rice on steps in green hills, seen from high up: flooded fields that mirror the sky, dikes to walk on, a hut under palms
// and the rainforest behind. In the dry season the rice gets ripe, is cut, and the earth cracks. Places are in units, see
// engine/grid.js.

import { POND } from "../../whole/shaders/pond.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    // The same place after the harvest.
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const rice = {
  id: "rice",
  title: "Rice steps",
  isWhole: true,
  getArt,
  // A wet and a dry season, from the rain of the place (see painted-state.js).
  followsRain: true,
  // A narrow screen shows the part around this column: the steps and the hut.
  focus: 420,
  water: POND,
  // The steps run down to us like a floor with its horizon up here.
  horizon: 10,
  skyRow: 35,
  skyScale: 0.24,
  skyStretch: 3,
  air: [0.5, 0.75, 0.7, 30],
  fogReach: 0.2,
  skyFog: 0.96,
  // The mist of the forest is in life.js: here it would lie on the steps in bars.
  mist: 0,
  // The hut.
  lamps: [{ x: 474, y: 158, radius: 40, power: 0.85 }],
  cloudShade: 0.7,
  makeLife,
};
