// What moves at the end of the Avenue de Camoëns: the tops of the chestnuts, their leaves in autumn, swifts in early summer, and the
// light of the 2 lamps. The Eiffel Tower stays dark at night. Nobody is there but us. It follows
// from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  drawLamps,
  getLights,
  getWet,
} from "../../cities/city-life.js";
import { clamp } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { drawLeaves } from "../../whole/leaves.js";
import { drawSwallows } from "../../whole/swallows.js";
import { LAMPS } from "./places.js";

// There is no water, only stones that get wet.
export { RIVER as WATER } from "../../whole/shaders/river.js";

const CITY_GLOW = { columns: [250, 350, 450], y: 226, radius: 260 };
const GLOWS = LAMPS.map(({ x, y, away, size }) => ({
  x,
  y,
  far: getDepth(away) - 0.01,
  radius: 34 * size,
}));
// The light of each lamp on the houses, the trees and the stones near it. The list ends with a lamp that has no reach.
const LIGHT_POOLS = [
  ...LAMPS.map(({ x, y, size, away }) => [x, y + 20 * size, 130 * size, getDepth(away)]),
  [0, 0, 0, 0],
];
// Where a leaf lets go: the band of the trees.
const CROWNS = { left: 215, right: 440, top: 206, bottom: 246 };
// Swifts are in Paris from May to the end of July, in months since 1 January.
const SWIFTS = { from: 4, to: 7 };

export function makeLife({ stage }) {
  function draw(now) {
    const { time, clock, season, weather, yearMonth } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawLamps(stage, GLOWS, { alpha: 0.7, star: 0.6, fog: 0.7, rain: 0.25 }, now);
    if (season.leavesFall) {
      drawLeaves(stage, { count: 6, area: CROWNS, far: [getDepth(4), getDepth(4.8)] }, now);
    }
    if (yearMonth >= SWIFTS.from && yearMonth < SWIFTS.to) {
      drawSwallows(stage, { middle: 70, high: 46 }, now);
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
        uLampTint: [1.12, 0.98, 0.8],
        uPostColor: [1, 0.86, 0.66],
        uPosts: LAMPS.map(({ x, foot, size }) => [x, foot, clamp(size)]),
      },
      sounds: { isSilentNight: true, leaves: 0.35 },
    };
  }

  return { draw };
}
