// What moves on Primrose Hill: the city behind the park with its lights and its planes, green parakeets, and the wind
// in the trees and the grass. Nobody is there but us. It follows from the clock alone.

import { getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { drawFlyby } from "../../whole/flyby.js";
import { drawLeaves } from "../../whole/leaves.js";
import { BT_TOWER, EYE_WHEEL, HORIZON, LAMPS, TOWER_LIGHTS } from "./places.js";

const WARM = [1, 0.78, 0.44];
const RED = [1, 0.16, 0.1];
const BLUE = [0.36, 0.42, 1];
const PINK = [1, 0.28, 0.5];
const FAR = getDepth(39);

const CLOUDS = [
  { piece: "cloudSoft", x: 420, y: 62, size: 0.8, speed: 0.35, from: 0 },
  { piece: "cloudTiny", x: 640, y: 96, size: 0.7, speed: 0.3, from: 0 },
  { piece: "cloudTower", x: 850, y: 84, size: 0.62, speed: 0.4, from: 0 },
  { piece: "cloudTiny", x: 250, y: 108, size: 0.6, speed: 0.28, from: 0 },
  { piece: "streakLong", x: 200, y: 26, size: 0.9, speed: 0.6, from: 0.1 },
  { piece: "streakMiddle", x: 560, y: 18, size: 1.1, speed: 0.7, from: 0.2 },
  { piece: "cloudRagged", x: 1010, y: 66, size: 0.8, speed: 0.45, from: 0.3 },
  { piece: "cloudLow", x: 330, y: 112, size: 0.7, speed: 0.3, from: 0.4 },
  { piece: "cloudTower", x: 640, y: 60, size: 0.9, speed: 0.5, from: 0.5 },
];

// The hawthorn is white in May, when the year stands here (see engine/season.js), and its berries are red from late summer on.
const BLOSSOM = { from: 0.3, full: 0.48, last: 0.74, gone: 0.9 };
// Farther away than the hawthorn, nothing blooms.
const HAWTHORN_FAR = getDepth(1.4);

// How many windows of the city have a light on, by the hour.
export function getCityLights(clock) {
  const evening = step(clock, 15, 18) * (1 - 0.55 * step(clock, 21, 24));
  const early = 0.45 - 0.27 * step(clock, 0, 2.5) + 0.5 * step(clock, 5.5, 8.5);
  return clock > 12 ? evening : early;
}

// A plane on its way to Heathrow comes this often, from the left to the right, in seconds.
const PLANE = { round: 95, seconds: 80, row: 44, falls: 13 };
const PLANE_COLOR = [0.86, 0.89, 0.94];

const PARAKEET = ["parakeet1", "parakeet2", "parakeet3", "parakeet4"];

// What can cross the hill, for getMoments. The green parakeets of London go to their sleeping trees before the evening.
const MOMENTS = [
  {
    id: "parakeets",
    slots: 1,
    weight: ({ clock, night, isRough }) =>
      night > 0.3 || isRough ? 0 : 1 + 1.6 * step(clock, 15, 17) + 1.2 * step(clock, 9, 7),
  },
];

export function makeLife({ stage }) {
  function drawParakeets({ seconds, seed }, { time }) {
    const random = (n) => getRandom(seed, n);
    const flock = { beat: PARAKEET, hang: 6.4, count: 3 + Math.floor(5 * random(21)) };
    const way = { y: 104 + 44 * random(22), rises: -20 * random(23), isLeft: random(20) < 0.5 };
    const pace = { speed: 78, beats: 6.4, size: 0.3, rests: 0.16, spread: 13 };
    const look = { ...flock, ...way, ...pace, far: getDepth(5) };
    drawFlyby(stage, look, { seconds, seed, time });
  }

  function drawPlane({ time, hour, weather, clock }) {
    // At night Heathrow sleeps.
    if (weather.cover > 0.5 || weather.fog > 0.2 || (clock > 0.2 && clock < 4.7)) {
      return;
    }
    const share = (time % PLANE.round) / PLANE.seconds;
    if (share > 1) {
      return;
    }
    const x = -20 + 680 * share;
    const y = PLANE.row + PLANE.falls * share;
    const look = { color: PLANE_COLOR, far: getDepth(58) };
    stage.addLine(
      { x: x - 3.4, y: y - 0.2 },
      { x: x + 3.2, y: y + 0.25 },
      { width: 0.85, ...look },
    );
    stage.addLine({ x: x - 3.4, y: y - 0.2 }, { x: x - 4, y: y - 1.5 }, { width: 0.6, ...look });
    stage.addLine({ x: x + 0.5, y: y + 0.2 }, { x: x - 1.5, y: y + 1.1 }, { width: 0.6, ...look });
    const light = { far: getDepth(57), star: 2 };
    stage.addGlow({
      x: x + 3.2,
      y,
      radius: 1.4,
      color: WARM,
      alpha: 0.4 + 0.6 * hour.night,
      ...light,
    });
    if (time % 1.3 < 0.12) {
      stage.addGlow({ x, y: y + 0.6, radius: 2, color: RED, alpha: 0.9, ...light });
    }
  }

  function drawCityLights({ time, hour }) {
    if (hour.lamp <= 0) {
      return;
    }
    const light = { far: FAR - 0.004, star: 1.8 };
    for (const [i, { x, y }] of TOWER_LIGHTS.entries()) {
      const isOn = i < 3 || (time * 0.7) % 2 < 1;
      const alpha = (isOn ? 0.9 : 0.15) * hour.lamp;
      stage.addGlow({ x, y, radius: 2.6, color: i < 3 ? RED : [1, 1, 1], alpha, ...light });
    }
    // The band of the BT Tower changes its color slowly.
    const color = getNoise(time / 11, 5) > 0.5 ? BLUE : PINK;
    for (let i = -1; i <= 1; i++) {
      const at = { x: BT_TOWER.x + i * BT_TOWER.half * 0.62, y: BT_TOWER.y };
      stage.addGlow({ ...at, radius: 3.2, color, alpha: 0.5 * hour.lamp, ...light, star: 0.6 });
    }
    // The wheel is a ring of small red lights. The roofs hide its lower half.
    const count = 26;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * (1 + (i + 0.5) / count);
      const x = EYE_WHEEL.x + EYE_WHEEL.radius * Math.cos(angle);
      const y = EYE_WHEEL.y + EYE_WHEEL.radius * Math.sin(angle);
      stage.addGlow({ x, y, radius: 1.5, color: PINK, alpha: 0.6 * hour.lamp, ...light, star: 1 });
    }
  }

  function drawLamps({ hour, weather }) {
    if (hour.lamp <= 0) {
      return;
    }
    const spread = 1 + 0.8 * weather.fog + 0.2 * weather.rain;
    for (const { x, y, foot } of LAMPS) {
      const far = getDepth(getFloorAway(foot, HORIZON)) - 0.01;
      const radius = 0.16 * (foot - HORIZON) * spread;
      stage.addGlow({ x, y, radius, color: WARM, far, alpha: 0.9 * hour.lamp, star: 1.2 });
    }
  }

  function draw(now) {
    const { clock, hour, season, weather } = now;
    drawClouds(stage, CLOUDS, now);
    drawPlane(now);
    drawCityLights(now);
    const outside = { clock, night: hour.night, isRough: isRoughWeather(weather) };
    for (const event of getMoments(MOMENTS, now.time, outside)) {
      drawParakeets(event, now);
    }
    drawLamps(now);
    if (season.leavesFall) {
      drawLeaves(
        stage,
        { count: 10, area: { left: 10, right: 130, top: 190, bottom: 318 }, far: [0.34, 0.38] },
        now,
      );
    }
    const { from, full, last, gone } = BLOSSOM;
    const blossom = step(season.at, from, full) * (1 - step(season.at, last, gone));
    return {
      values: {
        uLitWindows: getCityLights(clock),
        uBlossom: 0.68 * blossom,
        uBlossomFar: HAWTHORN_FAR,
        uBerries: step(season.at, 1.25, 1.6),
        // Daisies, from April to the first cold.
        uBloom: season.at > 0.25 && season.at < 1.9 ? 1.2 : 0,
        uGrassWaves: 0.22,
        // The grass of London stays green in winter.
        uDry: 0.3 * season.dryGrass,
      },
      sounds: { leaves: 0.6 * (1 - 0.5 * hour.night) * (weather.snow > 0.3 ? 0.4 : 1) },
    };
  }

  return { draw };
}
