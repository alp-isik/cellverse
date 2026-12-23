// What moves on Karl Johans gate: the clock of the Grand Hotel shows the real time, its flag flies from sunrise to sunset, the lamps
// light the wet stones, leaves fall in autumn, and gulls rest on the roofs. Nobody is there but us. It follows from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  getFloodLight,
  getLights,
  getWet,
} from "../../cities/oslo/oslo.js";
import { drawHands } from "../../whole/clock-hands.js";
import { drawFlag } from "../../whole/flag.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import { DIAL, FLAG, HORIZON, LAMPS, PERCHES } from "./places.js";

// There is no water, only stones that get wet.
export { RIVER as WATER } from "../../whole/shaders/river.js";

const HAND = [0.12, 0.11, 0.14];
const POLE = [0.86, 0.87, 0.88];
const GULL_METER = 11.4;
const CITY_GLOW = { columns: [260, 400], y: 236, radius: 230 };
const getFar = (row) => getDepth(getFloorAway(row, HORIZON));
// The light of each lamp on what stands near it. The list ends with a lamp that has no reach.
const LIGHT_POOLS = [
  ...LAMPS.map(({ x, y, foot, size }) => [x, y + 4 * size, 62 * size, getFar(foot)]),
  [0, 0, 0, 0],
];

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 2,
      perches: PERCHES.map(({ x, y, away, meter }) => ({
        x,
        y,
        far: getDepth(away) - 0.006,
        size: meter / GULL_METER,
      })),
      sky: { left: 240, right: 590, top: 30, bottom: 130, far: getDepth(4), size: 0.7 },
    },
  );

  function drawRoofFlag(now) {
    const far = getDepth(FLAG.away);
    const [x, foot] = [FLAG.x, FLAG.foot];
    stage.addLine({ x, y: foot }, { x, y: FLAG.y }, { width: 0.7, color: POLE, far });
    // A flag comes down at sunset.
    const isUp = now.hour.lamp < 0.5;
    if (isUp) {
      const place = { piece: "flag", x: x + 0.3 * now.windSide, y: FLAG.y };
      drawFlag(stage, { ...place, far: far - 0.004, size: 0.72 }, now);
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    // Fog spreads the light.
    const spread = 1 + 0.7 * weather.fog + 0.25 * weather.rain;
    for (const { x, y, foot, size } of LAMPS) {
      const light = { x, y, color: STREET_LIGHT, far: getFar(foot) - 0.01, star: 0.7 };
      stage.addGlow({
        ...light,
        radius: 26 * Math.max(size, 0.3) * spread,
        alpha: 0.7 * hour.lamp,
      });
    }
  }

  function draw(now) {
    const { time, clock, season, weather } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawHands(stage, DIAL, { clock, color: HAND, far: getDepth(DIAL.away) - 0.006 });
    drawRoofFlag(now);
    drawGulls(now);
    drawLamps(now);
    if (season.leavesFall) {
      const area = { left: 236, right: 306, top: 206, bottom: 268 };
      drawLeaves(stage, { count: 6, area, far: [getDepth(6), getDepth(12)] }, now);
    }
    return {
      values: {
        // A dry night has dew on the stones, and no puddles.
        uWet: Math.min(getWet(now), 0.13 + 1.4 * weather.rain + 0.3 * weather.fog + weather.snow),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: getLights(clock, time),
        uFloodLight: getFloodLight(clock),
        uFloodColor: [1.04, 0.84, 0.6],
        uFloodSoft: [1, 0.86, 0.62],
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT,
        uLampTint: [1.12, 0.92, 0.68],
        uPostColor: [1, 0.84, 0.6],
        uPosts: LAMPS.slice(0, 3).map(({ x, foot, size }) => [x, foot, size]),
      },
      sounds: { isSilentNight: true, leaves: 0.16 },
    };
  }

  return { draw };
}
