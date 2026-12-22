// The clouds of a whole painting: painted ones that travel with the wind. More of them come when the sky gets covered.

import { WIDTH } from "../engine/grid.js";
import { getRandom } from "../engine/math.js";
import { MODE } from "./kinds.js";

// Room past both edges, so a cloud is gone before it comes back on the other side.
const SPARE = 240;

// list: [{ piece, x, y, size, speed, from }]. from: how covered the sky must be for it, from 0 to 1.
export function drawClouds(stage, list, { cloudTravel, weather }) {
  list.forEach(({ piece, x, y, size, speed, from }, i) => {
    const amount = Math.min(1, Math.max(0, (weather.clouds - from) * 5 + (from === 0 ? 1 : 0)));
    if (amount === 0) {
      return;
    }
    const way = WIDTH + 2 * SPARE;
    const at = (((x + cloudTravel * speed) % way) + way) % way;
    stage.add({
      piece,
      x: at - SPARE,
      foot: y + 3 * getRandom(i, Math.floor((x + cloudTravel * speed) / way)),
      far: 1,
      mode: MODE.cloud,
      // Fog swallows them.
      alpha: amount * (piece.startsWith("streak") ? 0.75 : 1) * (1 - 0.8 * weather.fog),
      size,
    });
  });
}
