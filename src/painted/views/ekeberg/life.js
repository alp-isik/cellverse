// What moves in the view of Oslo from Ekeberg: one boat at a time in the bay behind Sørenga, the lights of the city, and gulls far below us. Nobody is there but us. It follows from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  drawLamps,
  getFlicker,
  getFloodLight,
  getLights,
} from "../../cities/city-life.js";
import { BOAT_MOMENTS, drawBoats } from "../../cities/oslo/boats.js";
import { getRandom } from "../../engine/math.js";
import { getDepth, getFloorDepth } from "../../whole/floor.js";
import { GULL_METER, makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import {
  HORIZON,
  MAST,
  PERCHES,
  SIGNS,
  SKI_JUMP,
  STREET_LAMPS,
  TOWER_LIGHTS,
  getMeter,
} from "./places.js";

export { RIVER as WATER } from "../../whole/shaders/river.js";

// Boats go over the bay behind Sørenga: they come from the open fjord at the left and disappear behind the Opera, or come out from
// there.
const WAY = { from: { x: -10, row: 165.6 }, to: { x: 256, row: 165.6 } };
const BOAT_PLACE = { ways: [WAY], getMeter, horizon: HORIZON };

// The sky glows over the middle of the city.
const CITY_GLOW = { columns: [90, 290, 480], y: 122, radius: 290 };
// The lamps whose light lies on the water.
const AT_WATER = STREET_LAMPS.filter(({ water }) => water !== null);
const RED = [1, 0.16, 0.1];
const SNOW_LIGHT = [0.92, 0.96, 1];
const BLUE = [0.25, 0.45, 1];
const LAMPS = STREET_LAMPS.map(({ x, y, foot, size }) => ({
  x,
  y,
  far: getFloorDepth(foot, HORIZON) - 0.01,
  radius: 3.6 * size,
}));
const JUMP = { ...SKI_JUMP, far: getDepth(45), radius: 5 };
const NO_LAMP = [0, 0, 0, 0];
const MOST_LAMPS = 24;
const LIGHT_POOLS = [
  // Under each lamp, on the ground.
  ...STREET_LAMPS.map(({ x, foot, size }) => [
    x,
    foot - 2,
    16 * size,
    getFloorDepth(foot, HORIZON),
  ]),
  ...new Array(MOST_LAMPS).fill(NO_LAMP),
].slice(0, MOST_LAMPS);

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      // They rest on the edge of the quay, small from up here.
      perches: PERCHES.map(({ x, y }) => ({
        x,
        y,
        far: getFloorDepth(y, HORIZON) - 0.006,
        size: getMeter(y) / GULL_METER,
      })),
      sky: { left: 60, right: 520, top: 118, bottom: 236, far: getDepth(1.5), size: 0.34 },
    },
  );

  function drawCityLights(now) {
    const { hour } = now;
    if (hour.lamp <= 0) {
      return;
    }
    const spread = { fog: 0.8, rain: 0.2 };
    drawLamps(stage, LAMPS, { ...spread, alpha: 0.85, star: 0.7 }, now);
    drawLamps(stage, [JUMP], { ...spread, color: SNOW_LIGHT, alpha: 0.4, star: 0.8 }, now);
    stage.addGlow({
      ...MAST,
      color: RED,
      far: getDepth(45),
      star: 1,
      radius: 1.8,
      alpha: hour.lamp,
    });
    for (const { x, y } of SIGNS) {
      const light = { x, y, color: BLUE, far: getDepth(7.9), star: 0.6 };
      stage.addGlow({ ...light, radius: 1.9, alpha: 0.75 * hour.lamp });
    }
    // Red lights warn the planes on the 2 highest towers.
    for (const { x, y } of TOWER_LIGHTS) {
      const light = { x, y, color: RED, far: getDepth(7.9), star: 1 };
      stage.addGlow({ ...light, radius: 1.8, alpha: 0.8 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock, season } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawBoats(stage, BOAT_MOMENTS, BOAT_PLACE, now);
    drawGulls(now);
    drawCityLights(now);
    if (season.leavesFall) {
      drawLeaves(
        stage,
        { count: 9, area: { left: 0, right: 560, top: 268, bottom: 350 }, far: [0.18, 0.24] },
        now,
      );
    }
    return {
      values: {
        uLitSorts: getLights(clock, time),
        uFloodLight: getFloodLight(clock),
        uFloodColor: [1.02, 0.96, 0.66],
        uFloodSoft: [0.8, 0.88, 1],
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uFogMirror: 0.9,
        uCalm: 1,
        uStreaks: [
          ...AT_WATER.map(({ x, water, size }, i) => [
            x,
            water,
            1.3 + 0.9 * size,
            (0.42 + 0.16 * getRandom(i, 3)) * size * getFlicker(time, i),
          ]),
        ],
      },
      sounds: { isSilentNight: true, leaves: 0.55 },
    };
  }

  return { draw };
}
