// What moves at the Pond: the water, the wind in the trees, their leaves in autumn, 2 mallards, and the light of the 3 lamps. Nobody
// is there but us. It follows from the clock alone.

import { STREET_LIGHT, drawCityGlow, drawLamps, getLights } from "../../cities/city-life.js";
import { getNoise } from "../../engine/math.js";
import { getDepth, getFloorDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { drawLeaves } from "../../whole/leaves.js";
import { makeLake } from "../../whole/shaders/lake.js";
import { DUCK_WATER, HORIZON, LAMPS, getMeter } from "./places.js";

// Nobody skates here.
export const WATER = makeLake({ ripple: "0.4" });

const CITY_GLOW = { columns: [150, 300, 450], y: 240, radius: 260 };
const GLOWS = LAMPS.map(({ x, y, away }) => ({ x, y, far: getDepth(away) - 0.01, radius: 15 }));
// The light of each lamp on the grass and the bushes near it. The list ends with a lamp that has no reach.
const LIGHT_POOLS = [
  ...LAMPS.map(({ x, y, away }) => [x, y + 8, 44, getDepth(away)]),
  [0, 0, 0, 0],
];
// The far lamp stands at the water: its light lies on it as a long streak.
const FAR_LAMP = LAMPS[2];
const STREAKS = [[FAR_LAMP.x, FAR_LAMP.foot, 2.2, 0.75]];
// Where a leaf lets go: the belt of the trees.
const CROWNS = { left: 0, right: 640, top: 175, bottom: 255 };
// How long a mallard is, in meters, and how many units its picture is wide.
const DUCKS = [
  { piece: "drake", seed: 11, long: 0.58, wide: 5.2 },
  { piece: "duck", seed: 11.7, long: 0.53, wide: 4.8 },
];

export function makeLife({ stage }) {
  // They swim where they want, one near the other, on a slow way that never repeats.
  function getPlace(seed, time) {
    const { left, right, near, far } = DUCK_WATER;
    return {
      x: left + (right - left) * getNoise(time / 47, seed),
      foot: far + (near - far) * getNoise(time / 71, seed + 30),
    };
  }

  function drawDucks({ time, hour, season, weather }) {
    // They leave when the ice comes, and sleep on the shore at night.
    if (season.ice > 0.05 || hour.lamp > 0.4) return;
    for (const { piece, seed, long, wide } of DUCKS) {
      const { x, foot } = getPlace(seed, time);
      const look = {
        piece,
        x,
        size: (long * getMeter(foot)) / wide,
        side: getPlace(seed, time + 1.5).x < getPlace(seed, time - 1.5).x ? -1 : 1,
      };
      const far = getFloorDepth(foot, HORIZON);
      const mirror = { mode: MODE.mirror, stretch: -0.8, alpha: 0.4 * (1 - weather.fog) };
      stage.add({ ...look, foot, order: far, ...mirror, far: far - 0.004 });
      stage.add({ ...look, foot: foot + 0.12 * Math.sin(time * 1.3 + seed), far: far - 0.01 });
    }
  }

  function draw(now) {
    const { time, clock, season } = now;
    drawCityGlow(stage, CITY_GLOW, now);
    drawLamps(stage, GLOWS, { alpha: 0.6, star: 0.5, fog: 0.7, rain: 0.25 }, now);
    if (season.leavesFall) {
      drawLeaves(stage, { count: 12, area: CROWNS, far: [getDepth(2), getDepth(5)] }, now);
    }
    drawDucks(now);
    const open = 1 - Math.min(1, season.ice * 1.4);
    return {
      values: {
        uCalm: 1,
        uFogMirror: 0.9,
        uLitSorts: getLights(clock, time),
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: STREET_LIGHT.map((value) => 0.8 * value),
        uLampTint: [1.06, 1, 0.9],
        uStreaks: STREAKS,
        uStreakColor: STREET_LIGHT,
      },
      sounds: { isSilentNight: true, lake: 0.2 * open, leaves: 0.45 },
    };
  }

  return { draw };
}
