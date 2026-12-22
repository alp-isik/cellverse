// What lives at the Thames in London: Big Ben shows the real time, the windows go on and off by the hour, buses and cabs
// drive over the bridge, boats go under it, the river follows the moon, and gulls live on the lamps. Nobody stands near us: the
// place itself is alive. It follows from the clock alone.

import { clamp, getNoise } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { drawHands } from "../../whole/clock-hands.js";
import { drawClouds } from "../../whole/clouds.js";
import { drawFlag } from "../../whole/flag.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import { drawFireworks } from "./fireworks.js";
import {
  BANK_LAMPS,
  BRIDGE_LAMPS,
  DIALS,
  FLAG_POLE,
  HORIZON,
  TOWER,
  WALL_LAMPS,
  followLine,
  getBridgeAway,
  getTideRow,
} from "./places.js";
import { BOAT_KINDS, drawBoatTrip, getStream, getTide, getWeekday } from "./river.js";
import { drawTraffic } from "./traffic.js";

const WARM = [1, 0.78, 0.44];
const DIAL_LIGHT = [1, 0.9, 0.66];
const HAND = [0.1, 0.1, 0.14];
// Under the arches green light shines from dusk until 2 at night.
const ARCH_LIGHT = [0.3, 0.9, 0.5];
const ARCHES = [
  { x: 66, y: 236, radius: 44 },
  { x: 189, y: 232, radius: 36 },
  { x: 274, y: 229, radius: 25 },
  { x: 334, y: 226, radius: 17 },
  { x: 376, y: 224, radius: 12 },
  { x: 406, y: 222, radius: 8 },
];

const CLOUDS = [
  { piece: "cloudSoft", x: 330, y: 92, size: 0.9, speed: 0.45, from: 0 },
  { piece: "cloudTiny", x: 560, y: 146, size: 0.8, speed: 0.35, from: 0 },
  { piece: "cloudTower", x: 830, y: 120, size: 0.8, speed: 0.5, from: 0 },
  { piece: "streakLong", x: 130, y: 44, size: 1, speed: 0.7, from: 0.15 },
  { piece: "cloudRagged", x: 1010, y: 80, size: 0.95, speed: 0.55, from: 0.3 },
  { piece: "streakMiddle", x: 600, y: 30, size: 1.2, speed: 0.8, from: 0.3 },
  { piece: "cloudLow", x: 690, y: 160, size: 0.85, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 420, y: 62, size: 1.05, speed: 0.6, from: 0.5 },
  { piece: "cloudRagged", x: 60, y: 140, size: 1, speed: 0.45, from: 0.55 },
];

const getFar = (foot) => getDepth(getFloorAway(foot, HORIZON));
// Gulls sit on the crowns of the big lamps and on the wall, each one as big as its place makes it.
const PERCHES = [
  { x: 45.4, y: 158, far: getFar(291) - 0.004, size: 2.3 },
  { x: 287.7, y: 164.8, far: getFar(321) - 0.004, size: 2.75 },
  { x: 156, y: 272, far: getFar(304) - 0.004, size: 2.4 },
  { x: 438, y: 294, far: getFar(334) - 0.004, size: 2.85 },
  { x: 526, y: 300.3, far: getFar(341) - 0.004, size: 2.95 },
];

const FLAG = { piece: "flag", ...FLAG_POLE, far: getDepth(28), size: 0.62 };

// How many windows have a light on, by the hour. Offices are dark at the weekend.
const LIT = [
  [0, 0.16],
  [2, 0.07],
  [5, 0.05],
  [7, 0.34],
  [9, 0.72],
  [17, 0.8],
  [18.5, 0.62],
  [20, 0.42],
  [22, 0.27],
  [24, 0.16],
];

export function getLitWindows(clock, weekday) {
  const isWeekend = weekday === 0 || weekday === 6;
  return followLine(LIT, clock) * (isWeekend ? 0.45 : 1);
}

// How strong the lamps shine that light the stone from below: until 1 at night, then only a few of them.
const getFloodLight = (clock) => (clock > 1 && clock < 5 ? 0.24 : 1);

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES,
      sky: { left: 60, right: 590, top: 50, bottom: 225, far: getDepth(3.4), size: 0.95 },
    },
  );

  function drawClock({ clock, hour }) {
    const far = getDepth(TOWER.away) - 0.004;
    for (const dial of DIALS) {
      const { x, y, half } = dial;
      drawHands(stage, dial, { clock, color: HAND, far });
      if (hour.lamp > 0) {
        const light = { color: DIAL_LIGHT, far: far - 0.004, star: 0 };
        stage.addGlow({ x, y, radius: 3.4 * half, alpha: 0.34 * hour.lamp, ...light });
      }
    }
  }

  function drawLamps({ hour, clock, weather, season }) {
    if (hour.lamp <= 0) {
      return;
    }
    // Fog spreads the light.
    const spread = 1 + 0.7 * weather.fog + 0.25 * weather.rain;
    for (const { x, y, foot } of WALL_LAMPS) {
      const light = { x, y, color: WARM, far: getFar(foot) - 0.01 };
      stage.addGlow({ ...light, radius: 27 * spread, alpha: 0.85 * hour.lamp, star: 0.8 });
    }
    for (const { x, y, size, water } of BRIDGE_LAMPS) {
      const light = { x, y, color: WARM, far: getDepth(4.6), alpha: 0.85 * hour.lamp };
      stage.addGlow({ ...light, radius: (4 + 9 * size) * spread, star: 1 + (water > 0 ? 0.2 : 0) });
    }
    for (const { x, y } of BANK_LAMPS) {
      const light = { x, y, color: WARM, far: getDepth(20), alpha: 0.85 * hour.lamp, star: 1.8 };
      stage.addGlow({ ...light, radius: 4 * spread });
    }
    if (clock > 12 || clock < 2) {
      for (const { x, y, radius } of ARCHES) {
        // Behind the face of the bridge, and before the inside of the arch.
        const far = getDepth(getBridgeAway(x) * 1.085);
        const light = { x, y, color: ARCH_LIGHT, far, star: 0 };
        stage.addGlow({ ...light, radius, alpha: 0.42 * hour.lamp * Math.max(0.3, hour.night) });
      }
    }
    // The light over the clock is on while Parliament sits.
    if (clock > 14 && clock < 22.5 && season.at !== 1) {
      const { x, y } = TOWER.lantern;
      const light = { x, y, color: WARM, far: getDepth(TOWER.away) - 0.01 };
      stage.addGlow({ ...light, radius: 7, alpha: 0.8 * hour.lamp, star: 1.6 });
    }
  }

  // How wet the stones are: rain, dew at night and in the morning, and a few damp places by day.
  function getWet({ hour, weather }) {
    const dew = 0.06 + 0.46 * Math.max(hour.night, 0.8 * hour.lowSun) + 0.12 * weather.cover;
    return clamp(Math.max(weather.rain * 1.4, dew, 0.55 * weather.fog, 0.6 * weather.snow));
  }

  function draw(state) {
    const { time, clock, weather, season, moonPhase } = state;
    const weekday = getWeekday(time);
    const tide = getTide(clock, moonPhase);
    const now = { ...state, wet: getWet(state), tide };
    drawClouds(stage, CLOUDS, now);
    drawClock(now);
    drawFlag(stage, FLAG, now);
    drawTraffic(stage, now);
    const isRough = isRoughWeather(weather);
    const outside = {
      clock,
      weekday,
      isRough,
      isStormy: weather.isStormy,
      isWarm: season.isWarm,
    };
    for (const event of getMoments(BOAT_KINDS, time, outside)) {
      drawBoatTrip(stage, event, now);
    }
    drawGulls(now);
    drawLamps(now);
    const burst = drawFireworks(stage, now);
    if (season.leavesFall) {
      drawLeaves(
        stage,
        { count: 16, area: { left: 410, right: 620, top: 40, bottom: 345 }, far: [0.24, 0.36] },
        now,
      );
    }
    // The river laps against the wall, louder when it is high.
    const lap = 0.5 + 0.5 * Math.sin(time * 1.1) * Math.sin(time * 0.31 + 2);
    const water = {
      volume: 0.02 + (0.04 + 0.12 * tide) * lap,
      hertz: 340 + 300 * lap,
      deep: 0.05 + 0.08 * lap,
    };
    const flicker = 0.94 + 0.06 * getNoise(time * 0.7, 3);
    return {
      // The bursts throw their light on the whole river.
      lamps: [{ x: 330, y: 180, radius: 420, power: 0.4 * burst }],
      values: {
        uWet: now.wet,
        uTide: tide,
        uFogMirror: 0.9,
        uStream: getStream(time, moonPhase),
        uLitWindows: getLitWindows(clock, weekday),
        uFloodLight: getFloodLight(clock),
        // The light of the left lamp stays weak: the title lies there.
        uPosts: [
          [WALL_LAMPS[0].x, WALL_LAMPS[0].foot, 0.28],
          [WALL_LAMPS[1].x, WALL_LAMPS[1].foot, 1],
          [560, 346, 0.4],
        ],
        uStreaks: [
          ...BRIDGE_LAMPS.map(({ x, size, water: row }) => [
            x,
            getTideRow(row, tide),
            2 + 4.5 * size,
            (0.55 + 0.3 * size) * flicker,
          ]),
          [405, getTideRow(224, tide), 10, 0.6 * getFloodLight(clock)],
          ...BANK_LAMPS.map(({ x }) => [x, getTideRow(224, tide), 2, 0.5 * flicker]),
        ],
      },
      sounds: { water, leaves: 0.2 },
    };
  }

  return { draw };
}
