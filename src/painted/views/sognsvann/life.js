// What moves at Sognsvann: only the water, the wind in the trees and the mist. Nobody is there but us.

export { FOREST_LAKE as WATER } from "./water.js";

export function makeLife() {
  function draw({ time, season }) {
    // Small waves lap at the beach. Under the ice it is quiet.
    const lap = 0.5 + 0.5 * Math.sin(time * 0.9) * Math.sin(time * 0.27 + 2);
    const open = 1 - Math.min(1, season.ice * 1.4);
    return {
      values: { uCalm: 1, uFogMirror: 0.9 },
      sounds: {
        water: {
          volume: (0.01 + 0.035 * lap) * open,
          hertz: 420 + 260 * lap,
          deep: (0.02 + 0.03 * lap) * open,
        },
        leaves: 0.5,
      },
    };
  }

  return { draw };
}
