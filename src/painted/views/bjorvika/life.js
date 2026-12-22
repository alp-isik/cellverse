// What moves in Bjørvika: the still water with the mirror image of the city, one small boat now and then in summer, gulls, and the
// light in the windows. Nobody is there but us. It follows from the clock alone.

import {
  BOAT_MOMENTS,
  STREET_LIGHT,
  drawCityGlow,
  drawSmallBoat,
  getFloodLight,
  getLights,
  getWet,
} from "../../cities/oslo/oslo.js";
import { getNoise } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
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

const getFar = (row) => getDepth(getFloorAway(row, HORIZON));
const WAYS = [
  { from: { x: -50, row: 230 }, to: { x: 690, row: 228 } },
  { from: { x: -60, row: 240 }, to: { x: 700, row: 236 } },
];
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id !== "islandBoat");
const GULL_METER = 11.4;
const OPERA_FAR = getDepth(17.5);
const QUAY_FAR = getDepth(18.5);
const CITY_GLOW = { columns: [120, 320, 520], y: 196, radius: 250 };
// The light of the lamps and of the halls on what stands near them. halls: how bright the halls are, from 0 to 1. A light that
// stands farther before a wall is weaker on it (see streetLight in land.js). The list ends with a lamp that has no reach.
const getLightPools = (halls) => [
  ...LAMPS.map(({ x, y }) => [x, y + 2, 13, QUAY_FAR]),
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
        far: getFar(foot) - 0.004,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 60, right: 590, top: 60, bottom: 205, far: getDepth(5), size: 0.6 },
    },
  );

  function drawBoats(now) {
    const { time, clock, season, weather } = now;
    const isRough = isRoughWeather(weather);
    const outside = { clock, isWarm: season.isWarm, isRough, fog: weather.fog };
    for (const event of getMoments(MOMENTS, time, outside)) {
      drawSmallBoat(stage, event, { ways: WAYS, getMeter, horizon: HORIZON }, now);
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const spread = 1 + 0.8 * weather.fog + 0.2 * weather.rain;
    for (const { x, y } of LAMPS) {
      const light = { x, y, color: STREET_LIGHT, far: QUAY_FAR - 0.01, star: 0.7 };
      stage.addGlow({ ...light, radius: 3.6 * spread, alpha: 0.85 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawBoats(now);
    drawGulls(now);
    drawLamps(now);
    const lap = 0.5 + 0.5 * Math.sin(time * 1.1) * Math.sin(time * 0.31 + 2);
    const flicker = (i) => 0.94 + 0.06 * getNoise(time * 0.7, i);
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
          ...LAMPS.map(({ x }, i) => [x, SHORE_ROW, 1.8, 0.46 * flicker(i)]),
          ...HALL_STREAKS.map((x) => [x, SHORE_ROW, 13, 0.2 * halls]),
        ],
      },
      sounds: {
        water: { volume: 0.02 + 0.05 * lap, hertz: 360 + 280 * lap, deep: 0.05 + 0.07 * lap },
        leaves: 0.05,
      },
    };
  }

  return { draw };
}
