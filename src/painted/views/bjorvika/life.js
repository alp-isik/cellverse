// What moves in Bjørvika: the still water with the mirror image of the city, one small boat now and then in summer, gulls, and the
// light in the windows. Nobody is there but us. It follows from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  drawLamps,
  getFlicker,
  getFloodLight,
  getLights,
  getWet,
} from "../../cities/city-life.js";
import { BOAT_MOMENTS, drawBoats } from "../../cities/oslo/boats.js";
import { getDepth, getFloorDepth } from "../../whole/floor.js";
import { GULL_METER, makeGulls } from "../../whole/gulls.js";
import {
  HALL_LIGHT,
  HALL_STREAKS,
  HORIZON,
  LAMPS,
  PERCHES,
  SHORE_ROW,
  getMeter,
} from "./places.js";

export { RIVER as WATER } from "../../whole/shaders/river.js";

const WAYS = [
  { from: { x: -50, row: 230 }, to: { x: 690, row: 228 } },
  { from: { x: -60, row: 240 }, to: { x: 700, row: 236 } },
];
const BOAT_PLACE = { ways: WAYS, getMeter, horizon: HORIZON };
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id !== "islandBoat");
const OPERA_FAR = getDepth(17.5);
const QUAY_FAR = getDepth(18.5);
const QUAY_LAMPS = LAMPS.map(({ x, y }) => ({ x, y, far: QUAY_FAR - 0.01, radius: 3.6 }));
const CITY_GLOW = { columns: [120, 320, 520], y: 196, radius: 250 };
// The light of the lamps and of the halls on what stands near them. halls: how bright the halls are, from 0 to 1. A light that
// stands farther before a wall is weaker on it (see streetLight in land.js). The list ends with a lamp that has no reach.
const getLightPools = (halls) => [
  ...LAMPS.map(({ x, foot }) => [x, foot - 1, 13, QUAY_FAR]),
  ...HALL_LIGHT.map(({ x, y, reach }) => [x, y, reach, OPERA_FAR - 0.03 - 0.05 * (1 - halls)]),
  [0, 0, 0, 0],
];

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 3,
      perches: PERCHES.map(({ x, y, foot }) => ({
        x,
        y,
        far: getFloorDepth(foot, HORIZON) - 0.004,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 60, right: 590, top: 60, bottom: 205, far: getDepth(5), size: 0.6 },
    },
  );

  function draw(now) {
    const { time, clock } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawBoats(stage, MOMENTS, BOAT_PLACE, now);
    drawGulls(now);
    drawLamps(stage, QUAY_LAMPS, { alpha: 0.85, star: 0.7, fog: 0.8, rain: 0.2 }, now);
    const lights = getLights(clock, time);
    const halls = lights[2];
    return {
      values: {
        uWet: getWet(now),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: lights,
        uFloodLight: getFloodLight(clock),
        uFloodSoft: [0.8, 0.88, 1],
        uStreetLamps: getLightPools(halls),
        uStreetColor: STREET_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        // The halls throw a wide, soft light on the water, as far as we can see it.
        uStreaks: [
          ...LAMPS.map(({ x }, i) => [x, SHORE_ROW, 1.8, 0.46 * getFlicker(time, i)]),
          ...HALL_STREAKS.map((x) => [x, SHORE_ROW, 13, 0.2 * halls]),
        ],
      },
      sounds: {
        isSilentNight: true,
        leaves: 0.05,
      },
    };
  }

  return { draw };
}
