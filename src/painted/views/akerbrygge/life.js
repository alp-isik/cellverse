// What moves at Aker Brygge: the 3 clocks show the real time, the lamps light the wet planks, a small boat goes out now and then in
// summer, and gulls rest on the docks. Nobody is there but us. It follows from the clock alone.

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
import { drawHands, drawRing } from "../../whole/clock-hands.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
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

const HAND = [0.12, 0.11, 0.14];
const GOLD = [0.93, 0.74, 0.3];
// Brighter in the dark, or the night would swallow it.
const GOLD_LIT = [1, 0.92, 0.6];
// The spotlights on the poles are whiter than the old lamps.
const SPOT = [1, 0.9, 0.74];
const GULL_METER = 11.4;
const getFar = (row) => getDepth(getFloorAway(row, HORIZON));

// A small boat comes in from the fjord at the right and disappears behind the restaurant boat, or goes out from there.
const WAYS = [{ from: { x: 372, row: 189.2 }, to: { x: 664, row: 191 } }];
// Only the motorboat is low enough to hide there.
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id === "motorboat");
const CITY_GLOW = { columns: [250, 420], y: 172, radius: 230 };

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 3,
      perches: PERCHES.map(({ x, y, foot }) => ({
        x,
        y,
        far: getFar(foot) - 0.006,
        size: getMeter(foot) / GULL_METER,
      })),
      sky: { left: 200, right: 610, top: 50, bottom: 200, far: getDepth(3.4), size: 0.8 },
    },
  );

  function drawClocks({ clock, hour }) {
    for (const dial of DIALS) {
      drawHands(stage, dial, { clock, color: HAND, far: getDepth(dial.away) - 0.006 });
    }
    // The clock of the City Hall is only a ring, strokes and hands of gold on the brick. At night it glows a bit.
    const look = {
      color: hour.lamp > 0.5 ? GOLD_LIT : GOLD,
      far: getDepth(CITY_HALL_CLOCK.away) - 0.006,
    };
    drawRing(stage, CITY_HALL_CLOCK, look);
    drawHands(stage, CITY_HALL_CLOCK, { ...look, clock });
  }

  function drawBoats(now) {
    const { time, clock, season, weather } = now;
    const isRough = isRoughWeather(weather);
    const outside = { clock, isWarm: season.isWarm, isRough, fog: weather.fog };
    for (const event of getMoments(MOMENTS, time, outside)) {
      drawSmallBoat(stage, event, { ways: WAYS, getMeter, horizon: HORIZON }, now);
    }
  }

  function drawLamps({ time, hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    // Fog spreads the light.
    const spread = 1 + 0.7 * weather.fog + 0.25 * weather.rain;
    for (const { heads, foot, size } of POLES) {
      for (const { x, y } of heads) {
        const light = { x, y, color: SPOT, far: getFar(foot) - 0.01, star: 0.6 };
        stage.addGlow({ ...light, radius: 17 * size * spread, alpha: 0.7 * hour.lamp });
      }
    }
    // The lamp of the lighthouse swells and fades.
    const beat = 0.5 + 0.5 * Math.sin((time * 2 * Math.PI) / 7);
    const light = { x: LANTERN.x, y: LANTERN.y, color: STREET_LIGHT, far: getFar(LANTERN.foot) };
    stage.addGlow({
      ...light,
      far: light.far - 0.01,
      radius: 20 * spread,
      alpha: (0.3 + 0.45 * beat) * hour.lamp,
      star: 0.6,
    });
  }

  function draw(now) {
    const { time, clock } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawClocks(now);
    drawBoats(now);
    drawGulls(now);
    drawLamps(now);
    const lap = 0.5 + 0.5 * Math.sin(time * 1.1) * Math.sin(time * 0.31 + 2);
    const flicker = (i) => 0.94 + 0.06 * getNoise(time * 0.7, i);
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
        uStreaks: FAR_LIGHTS.map((x, i) => [x, FAR_ROW, 1.8, 0.42 * flicker(i)]),
      },
      sounds: {
        water: { volume: 0.02 + 0.06 * lap, hertz: 360 + 300 * lap, deep: 0.05 + 0.08 * lap },
        leaves: 0.12,
      },
    };
  }

  return { draw };
}
