// The coast of the tundra near both poles: a low headland with a few houses, a big open bay, and mossy ground with 3
// boulders in front. The place picks what stands behind the bay: the mountains and the glacier of a fjord, the ice cliff of
// Antarctica, or only the horizon. Places are in units, see engine/grid.js.

import { ICE_SEA } from "../../whole/shaders/ice.js";
import { makeLife } from "./life.js";
import { HORIZON } from "./places.js";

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

export const tundra = {
  id: "tundra",
  title: "Tundra and ice",
  isWhole: true,
  getArt,
  // The red leaves, the snow and the ice of the sea follow the frost of each month (see getTundraYear in season-stage.js).
  isTundra: true,
  // A narrow screen shows the part around this column: the iceberg.
  focus: 420,
  water: ICE_SEA,
  horizon: HORIZON,
  // A big city stands on the far shore of its lake, like Norilsk.
  city: { x: 420, row: 142, scale: 0.34, away: 40, haze: 0.4 },
  air: [0.6, 0.6, 0.72, 20],
  fogReach: 0.22,
  skyFog: 0.92,
  mist: 0.5,
  lamps: [],
  cloudShade: 1,
  makeLife,
};
