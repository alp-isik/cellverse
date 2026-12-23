// What moves at Blues Point: the harbour, one white sailing boat now and then, gulls, the lights of the bridge and the houses, and the
// fireworks of New Year. Nobody is there but us. It follows from the clock alone.

import {
  STREET_LIGHT,
  drawCityGlow,
  drawLamps,
  getFlicker,
  getFloodLight,
  getLights,
} from "../../cities/city-life.js";
import { BOAT_MOMENTS, drawBoats } from "../../cities/oslo/boats.js";
import { drawFireworks } from "../../whole/fireworks.js";
import { getDepth } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { makeOpenWater } from "../../whole/shaders/open-water.js";
import { BRIDGE_AWAY, HORIZON, ROAD_LAMPS, SHORE_ROW, STREAKS, getMeter } from "./places.js";

// The steel of the arch is thin and high over the water.
export const WATER = makeOpenWater({ tallest: 42 });

const WAYS = [
  { from: { x: -60, row: 230 }, to: { x: 700, row: 228.5 } },
  { from: { x: -80, row: 236 }, to: { x: 720, row: 233.5 } },
];
const BOAT_PLACE = { ways: WAYS, getMeter, horizon: HORIZON };
// The other boats of the app are from Norway.
const MOMENTS = BOAT_MOMENTS.filter(({ id }) => id === "sail");
const CITY_GLOW = { columns: [120, 320, 520], y: 216, radius: 260 };
// The 4 towers of the bridge stand in golden light, and the shells of the Opera House in soft white.
const TOWER_LIGHT = [1.75, 1.22, 0.62];
const SHELL_LIGHT = [1.12, 1.06, 0.98];
const GLOWS = ROAD_LAMPS.map((lamp) => ({ ...lamp, far: getDepth(BRIDGE_AWAY) - 0.01, radius: 4 }));
const LAMP_LOOK = { color: [1, 0.9, 0.72], alpha: 0.8, star: 1.4, fog: 0.8, rain: 0.25 };
// The rockets go up behind the bridge.
const FIREWORKS = {
  ...{ left: 110, right: 530, top: 30, bottom: 130 },
  ...{ foot: 214, far: getDepth(BRIDGE_AWAY + 3) },
};
// The sea wall where the gulls sit goes on at both sides of the picture.
const PERCHES = [
  { x: -40, y: 300 },
  { x: 690, y: 296 },
  { x: -60, y: 312 },
  { x: 710, y: 306 },
].map((place) => ({ ...place, far: getDepth(1.8), size: 1.1 }));

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES,
      sky: { left: 60, right: 590, top: 40, bottom: 190, far: getDepth(3.4), size: 0.6 },
    },
  );

  function draw(now) {
    const { time, clock } = now;
    const flood = getFloodLight(clock);
    drawCityGlow(stage, CITY_GLOW, now);
    drawLamps(stage, GLOWS, LAMP_LOOK, now);
    drawBoats(stage, MOMENTS, BOAT_PLACE, now);
    drawGulls(now);
    const burst = drawFireworks(stage, FIREWORKS, now);
    return {
      // The bursts throw their light on the bridge and the water.
      lamps: [{ x: 320, y: 150, radius: 420, power: 0.4 * burst }],
      values: {
        // The harbour is open to the sea: it is never a mirror.
        uChop: 0.5,
        uFogMirror: 0.9,
        uLitSorts: getLights(clock, time),
        uFloodLight: flood,
        uFloodColor: TOWER_LIGHT,
        uFloodSoft: SHELL_LIGHT,
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uStreaks: STREAKS.map(({ x, wide, light }, i) => [
          ...[x, SHORE_ROW, wide],
          light * flood * getFlicker(time, i),
        ]),
      },
      sounds: { isSilentNight: true, surf: 0.08, leaves: 0.05 },
    };
  }

  return { draw };
}
