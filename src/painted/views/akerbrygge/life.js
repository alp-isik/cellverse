// What moves at Aker Brygge: the 3 clocks show the real time, the lamps light the wet planks, a small boat goes out now and then in
// summer, and gulls rest on the docks. Nobody is there but us. It follows from the clock alone.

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
import { drawHands, drawRing } from "../../whole/clock-hands.js";
import { getDepth, getFloorDepth } from "../../whole/floor.js";
import { GULL_METER, makeGulls } from "../../whole/gulls.js";
import {
  CITY_HALL_CLOCK,
  DIALS,
  FAR_LIGHTS,
  FAR_ROW,
  HORIZON,
  LANTERN,
  PERCHES,
  POLES,
  getMeter,
} from "./places.js";

export { RIVER as WATER } from "../../whole/shaders/river.js";

const HAND = [0.12, 0.11, 0.14];
const GOLD = [0.93, 0.74, 0.3];
// The spotlights on the poles are whiter than the old lamps.
const SPOT = [1, 0.9, 0.74];

// A small boat comes in from the fjord at the right and disappears behind the restaurant boat, or goes out from there.
const WAYS = [{ from: { x: 372, row: 189.2 }, to: { x: 664, row: 191 } }];
const BOAT_PLACE = { ways: WAYS, getMeter, horizon: HORIZON };
// Only the motorboat is low enough to hide there.
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id === "motorboat");
// The lamps on the poles and in the lighthouse. Fog spreads the light.
const LIGHT = { star: 0.6, fog: 0.7, rain: 0.25 };
const POLE_LAMPS = POLES.flatMap(({ heads, foot, size }) =>
  heads.map(({ x, y }) => ({ x, y, far: getFloorDepth(foot, HORIZON) - 0.01, radius: 17 * size })),
);
const LANTERN_LAMP = { ...LANTERN, far: getFloorDepth(LANTERN.foot, HORIZON) - 0.01, radius: 20 };
const CITY_GLOW = { columns: [250, 420], y: 172, radius: 230 };

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 3,
      perches: PERCHES.map(({ x, y, foot }) => ({
        x,
        y,
        far: getFloorDepth(foot, HORIZON) - 0.006,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 200, right: 610, top: 50, bottom: 200, far: getDepth(3.4), size: 0.8 },
    },
  );

  function drawClocks({ clock, hour }) {
    for (const dial of DIALS) {
      drawHands(stage, dial, { clock, color: HAND, far: getDepth(dial.away) - 0.006 });
    }
    // The clock of the City Hall is only a ring, strokes and hands of gold on the brick. At night they shine.
    const look = {
      color: GOLD,
      shine: hour.lamp,
      far: getDepth(CITY_HALL_CLOCK.away) - 0.006,
    };
    drawRing(stage, CITY_HALL_CLOCK, look);
    drawHands(stage, CITY_HALL_CLOCK, { ...look, clock });
  }

  function draw(now) {
    const { time, clock } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawClocks(now);
    drawBoats(stage, MOMENTS, BOAT_PLACE, now);
    drawGulls(now);
    drawLamps(stage, POLE_LAMPS, { ...LIGHT, color: SPOT, alpha: 0.7 }, now);
    // The lamp of the lighthouse swells and fades.
    const beat = 0.5 + 0.5 * Math.sin((time * 2 * Math.PI) / 7);
    drawLamps(stage, [LANTERN_LAMP], { ...LIGHT, alpha: 0.3 + 0.45 * beat }, now);
    return {
      values: {
        uWet: getWet(now),
        uFogMirror: 0.9,
        uCalm: 1,
        uLitSorts: getLights(clock, time),
        uFloodLight: 0.6 * getFloodLight(clock),
        uFloodColor: [0.98, 0.86, 0.7],
        uLampTint: [1.12, 0.92, 0.68],
        uPostColor: [1, 0.84, 0.6],
        uPosts: POLES.slice(0, 3).map(({ heads, foot, size }) => [heads[0].x, foot, size]),
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uStreaks: FAR_LIGHTS.map((x, i) => [x, FAR_ROW, 1.8, 0.42 * getFlicker(time, i)]),
      },
      sounds: {
        isSilentNight: true,
        leaves: 0.12,
      },
    };
  }

  return { draw };
}
