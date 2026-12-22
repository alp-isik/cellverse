// Dry hills with olive trees and cypresses, as around Izmir, Athens or Siena: a village on a round hill under a windmill,
// seen from an old terrace with one very old olive tree. It is green in the mild winter, full of flowers in spring and gold
// in the dry summer. Places are in units, see engine/grid.js.

import { STREAM_WATER } from "../../whole/shaders/stream.js";
import { getWalkerArt } from "../../whole/art.js";
import { makeLife } from "./life.js";

function getArt(quality) {
  const at = (name) => new URL(`./${quality}/${name}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    // The same place in high summer.
    bare: at("bare.webp"),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...getWalkerArt(),
  };
}

export const hills = {
  id: "hills",
  title: "Dry hills",
  isWhole: true,
  getArt,
  // Green after the first rains of autumn, gold in the dry summer, with flowers in between (see painted-state.js).
  followsRain: true,
  hasGreenWinter: true,
  // A narrow screen shows the part around this column: the village, the windmill and the lane.
  focus: 262,
  // There is no water in it, but every view names one.
  water: STREAM_WATER,
  // The terrace and the valley are one level floor. The sun goes down behind the hills, higher in the picture.
  horizon: 148,
  skyRow: 88,
  skyScale: 0.5,
  skyStretch: 1.4,
  // A big city lies in the plain between the green hill at the left and the blue ones behind it.
  city: { x: 48, row: 117, scale: 0.34, away: 30, haze: 0.62 },
  air: [0.5, 0.62, 0.72, 26],
  fogReach: 0.11,
  skyFog: 0.94,
  mist: 0.5,
  // The lanes of the village.
  lamps: [
    { x: 118, y: 140, radius: 26, power: 0.5 },
    { x: 214, y: 140, radius: 30, power: 0.55 },
    { x: 252, y: 118, radius: 24, power: 0.45 },
    { x: 300, y: 142, radius: 26, power: 0.5 },
  ],
  cloudShade: 0.8,
  makeLife,
};
