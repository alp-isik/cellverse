// What moves at the lighthouse Dyna: the fjord, its light, the flag by day, one boat at a time and gulls. Nobody is there but us.
// It follows from the clock alone.

import {
  BOAT_MOMENTS,
  STREET_LIGHT,
  drawIslandBoat,
  drawSmallBoat,
  getLights,
} from "../../cities/oslo/oslo.js";
import { clamp, getNoise, step } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { drawFlag } from "../../whole/flag.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import {
  FAR_HOUSES,
  HORIZON,
  LANTERN,
  PERCHES,
  POLE,
  ROCK_ROW,
  SHORE_ROW,
  getMeter,
} from "./places.js";

export { OPEN_FJORD as WATER } from "./water.js";

const getFar = (row) => getDepth(getFloorAway(row, HORIZON));
const ROCK_FAR = getFar(ROCK_ROW);
// Boats pass between the rock and the far shore.
const WAYS = [
  { from: { x: -60, row: 203 }, to: { x: 700, row: 202 } },
  { from: { x: -60, row: 208 }, to: { x: 700, row: 206 } },
];
const GULL_METER = 11.4;

// The real light has 3 short dark moments every 8 seconds: [when it goes out, when it comes back], in seconds.
const ROUND = 8;
const DARK = [
  [0, 0.9],
  [1.9, 2.8],
  [3.8, 4.7],
];
const SWITCH = 0.14;

// How bright the lamp is now, from 0 to 1.
export function getLamp(time) {
  const seconds = time % ROUND;
  const dark = DARK.map(
    ([out, back]) => step(seconds, out, out + SWITCH) * (1 - step(seconds, back - SWITCH, back)),
  );
  return 1 - Math.max(...dark);
}

// In Norway a flag goes up at 8, or at 9 in winter, and comes down with the sun, at 21 at the latest. It needs about a minute.
// Gives how far up it is, from 0 to 1.
const HOURS_TO_RAISE = 1 / 60;
export function getFlagHeight({ clock, sun, yearMonth = 6 }) {
  const isWinter = yearMonth < 2 || yearMonth >= 10;
  const raised = clamp((clock - (isWinter ? 9 : 8)) / HOURS_TO_RAISE);
  const lowered = clamp((21 - clock) / HOURS_TO_RAISE);
  // The sun needs 1 to 2 minutes for this part of a degree.
  return Math.min(raised, lowered, clamp((sun.isSun ? sun.height : 0) / 0.2));
}

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES.map(({ x, y, foot }) => ({
        x,
        y,
        far: getFar(foot) - 0.006,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 40, right: 610, top: 60, bottom: 200, far: getDepth(4.2), size: 0.7 },
    },
  );

  function drawBoats(now) {
    const { time, clock, season, weather } = now;
    const isRough = isRoughWeather(weather);
    const outside = { clock, isWarm: season.isWarm, isRough, fog: weather.fog };
    const place = { ways: WAYS, getMeter, horizon: HORIZON };
    for (const event of getMoments(BOAT_MOMENTS, time, outside)) {
      if (event.id === "islandBoat") {
        drawIslandBoat(stage, event, place, now);
      } else {
        drawSmallBoat(stage, event, place, now);
      }
    }
  }

  function drawPoleFlag(now) {
    const height = getFlagHeight(now);
    if (height <= 0 || now.weather.isStormy) {
      return;
    }
    const y = POLE.y + (1 - height) * (POLE.foot - POLE.y - 24);
    drawFlag(stage, { piece: "flag", x: POLE.x, y, far: ROCK_FAR - 0.004, size: 1.15 }, now);
  }

  function drawLantern({ time, hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const strength = hour.lamp * getLamp(time);
    const spread = 1 + 0.9 * weather.fog + 0.25 * weather.rain;
    const light = { ...LANTERN, color: STREET_LIGHT, far: ROCK_FAR - 0.02 };
    stage.addGlow({ ...light, radius: 11 * spread, alpha: 0.85 * strength, star: 1 });
    stage.addGlow({ ...light, radius: 44 * spread, alpha: 0.16 * strength, star: 0 });
  }

  function draw(now) {
    const { time, clock, weather } = now;
    const lamp = getLamp(time);
    drawBoats(now);
    drawPoleFlag(now);
    drawGulls(now);
    drawLantern(now);
    const [homes, offices] = getLights(clock, time);
    const flicker = (i) => 0.94 + 0.06 * getNoise(time * 0.7, i);
    const swell = 0.5 + 0.5 * Math.sin(time * 0.8) * Math.sin(time * 0.23 + 1);
    const wind = Math.min(1, weather.wind / 2);
    return {
      values: {
        // Out on the fjord the water is never as still as in the harbour.
        uCalm: clamp(0.75 - 0.6 * wind),
        uFogMirror: 0.9,
        // The third number is the glass of the lantern room.
        uLitSorts: [homes, offices, 0.12 + 0.88 * lamp],
        uStreakColor: STREET_LIGHT.map((value) => 0.95 * value),
        uStreaks: [
          [LANTERN.x, ROCK_ROW, 4.2, 0.95 * lamp],
          ...FAR_HOUSES.map((x, i) => [x, SHORE_ROW, 1.2, 0.2 * flicker(i)]),
        ],
      },
      sounds: {
        water: {
          volume: 0.03 + 0.07 * swell * (0.6 + wind),
          hertz: 360 + 280 * swell,
          deep: 0.07 + 0.12 * swell,
        },
        leaves: 0,
      },
    };
  }

  return { draw };
}
