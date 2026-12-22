// What moves in Damstredet: smoke from the chimneys when it is cold, the light of the 3 lamps, and falling leaves in autumn. Nobody is
// there but us. It follows from the clock alone.

import { STREET_LIGHT, drawCityGlow, getLights, getWet } from "../../cities/oslo/oslo.js";
import { clamp } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { drawLeaves } from "../../whole/leaves.js";
import { drawSmoke } from "../../whole/smoke.js";
import { CHIMNEYS, LAMPS } from "./places.js";

// There is no water, only stones that get wet.
export { RIVER as WATER } from "../../whole/shaders/river.js";

const CITY_GLOW = { columns: [260, 400], y: 186, radius: 230 };
// The light of each lamp on the walls, the plants and the stones near it. The list ends with a lamp that has no reach.
const LIGHT_POOLS = [
  ...LAMPS.map(({ x, y, size, away }) => [x, y + 20 * size, 120 * size, getDepth(away)]),
  [0, 0, 0, 0],
];

export function makeLife({ stage }) {
  // People light their stoves when it is cold, and not while they sleep.
  function drawChimneys(now) {
    const { season, clock } = now;
    const isAwake = clock > 6.5 && clock < 23.5;
    if (season.isWarm || !isAwake) {
      return;
    }
    for (const [seed, { x, y, away, size }] of CHIMNEYS.entries()) {
      drawSmoke(
        stage,
        {
          ...{ x, y, far: getDepth(away) + 0.004, seed, seconds: 9, alpha: 0.42 },
          ...{ high: 44 * size, drift: [6 * size, 26 * size], size: [0.09 * size, 0.42 * size] },
        },
        now,
      );
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    // Fog spreads the light.
    const spread = 1 + 0.7 * weather.fog + 0.25 * weather.rain;
    for (const { x, y, away, size } of LAMPS) {
      const light = { x, y, color: STREET_LIGHT, far: getDepth(away) - 0.01, star: 0.6 };
      stage.addGlow({ ...light, radius: 34 * size * spread, alpha: 0.7 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock, season, weather } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawChimneys(now);
    drawLamps(now);
    if (season.leavesFall) {
      const area = { left: 470, right: 640, top: 150, bottom: 330 };
      drawLeaves(stage, { count: 5, area, far: [getDepth(1.1), getDepth(1.5)] }, now);
    }
    return {
      values: {
        // A dry night has dew on the stones, and no puddles.
        uWet: Math.min(getWet(now), 0.13 + 1.4 * weather.rain + 0.3 * weather.fog + weather.snow),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: getLights(clock, time),
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT.map((value) => 0.9 * value),
        uLampTint: [1.12, 0.92, 0.68],
        uPostColor: [1, 0.84, 0.6],
        uPosts: LAMPS.map(({ x, foot, size }) => [x, foot, clamp(size)]),
      },
      sounds: { isSilentNight: true, leaves: 0.3 },
    };
  }

  return { draw };
}
