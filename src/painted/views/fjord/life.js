// What lives in the fjord: clouds, a fishing boat that comes home and goes out again, a sail in summer, gulls, hikers
// on the stairs, and now and then an eagle or a whale.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { drawBoat, makeTrip } from "../../whole/boats.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, toPicture } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { MODE } from "../../whole/kinds.js";
import { getCrowd } from "../../whole/strolls.js";

const HORIZON = 33;
const LANTERN = [1, 0.82, 0.5];

const CLOUDS = [
  { piece: "cloudSoft", x: 120, y: 28, size: 0.6, speed: 0.4, from: 0 },
  { piece: "cloudLow", x: 420, y: 27, size: 0.5, speed: 0.4, from: 0 },
  { piece: "cloudTiny", x: 700, y: 28, size: 0.5, speed: 0.36, from: 0 },
  { piece: "cloudRagged", x: 860, y: 27, size: 0.55, speed: 0.4, from: 0 },
  { piece: "streakLong", x: 300, y: 15, size: 1, speed: 0.7, from: 0.15 },
  { piece: "cloudTower", x: 560, y: 30, size: 0.45, speed: 0.42, from: 0.3 },
  { piece: "cloudSoft", x: 980, y: 29, size: 0.8, speed: 0.45, from: 0.4 },
  { piece: "streakMiddle", x: 760, y: 11, size: 1.2, speed: 0.75, from: 0.35 },
];

// From the open sea to the jetty of the boathouses.
const HOME = makeTrip([
  { across: 1.2, away: 34 },
  { across: 0.9, away: 12 },
  { across: 0.75, away: 5.4 },
  { across: 0.3, away: 2.6 },
  { across: 0, away: 1.5 },
  { across: -0.012, away: 1.17 },
]);
// A sail goes past, far out.
const PAST = makeTrip([
  { across: -5, away: 26 },
  { across: -0.6, away: 9.5 },
  { across: 0.9, away: 5.2 },
  { across: 4.2, away: 9 },
  { across: 9, away: 20 },
]);
// In seconds: how often the fishing boat comes, how long a way takes, and how long it lies at the jetty.
const ROUND = 1300;
const WAY = 260;
const STAY = 330;
const SAIL_ROUND = 900;
const SAIL_WAY = 420;

// The stairs, from the lower edge down along the cliff to where the rock hides them: x and row of the feet, and how tall
// a hiker is there.
const STAIRS = [
  { x: 525, foot: 392, tall: 92 },
  { x: 527, foot: 352, tall: 81 },
  { x: 537, foot: 320, tall: 71 },
  { x: 552, foot: 301, tall: 57 },
  { x: 540, foot: 288, tall: 50 },
  { x: 512, foot: 274, tall: 40 },
  { x: 493, foot: 262, tall: 33 },
  { x: 491, foot: 250, tall: 29 },
  { x: 503, foot: 238, tall: 25 },
  { x: 511, foot: 231, tall: 23 },
];
// The same distances as in the mask, see fjord_painting.py.
const getStairsAway = (foot) => 0.8 * (0.27 / 0.8) ** ((foot - 230) / 130);
// How many meters somebody has gone at each point of the stairs.
const STAIR_METERS = STAIRS.reduce((sums, { x, foot, tall }, i) => {
  if (i === 0) {
    return [0];
  }
  const before = STAIRS[i - 1];
  // Toward us the way is longer than it looks.
  const units = Math.hypot(x - before.x, (foot - before.foot) * 1.5);
  return [...sums, sums[i - 1] + (units / ((tall + before.tall) / 2)) * 1.75];
}, []);
const STAIRS_LENGTH = STAIR_METERS.at(-1);
// Hikers come this often, in seconds. They stop at some meters, and look at the fjord for a while.
const HIKE = { round: 330, speed: 0.62, stop: 2.7, look: [60, 150] };

// Where a gull can stand: on the jetty, the roofs, the posts of the stairs, the gallery of the lighthouse, the bridge and
// a rock in the heather. size: 1 is a gull with wings of 16 units.
const PERCHES = [
  { x: 332.5, y: 300, far: getDepth(1.08), size: 0.42 },
  { x: 208.5, y: 54, far: getDepth(1.4), size: 0.32 },
  { x: 126, y: 284, far: getDepth(0.27), size: 2.3 },
  { x: 396, y: 276, far: getDepth(1.02), size: 0.42 },
  { x: 482, y: 275.5, far: getDepth(0.36), size: 1.9 },
  { x: 156, y: 138, far: getDepth(1.4), size: 0.4 },
  { x: 602, y: 268, far: getDepth(0.33), size: 2.2 },
];

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 5,
      perches: PERCHES,
      sky: { top: 60, bottom: 230, far: getDepth(1), size: 0.6 },
    },
  );

  // It comes in, lies at the jetty, and goes out. Gives its wake.
  function drawFishingBoat({ time, hour }) {
    const seconds = time % ROUND;
    const isBack = seconds > WAY + STAY;
    const share = clamp(isBack ? (seconds - WAY - STAY) / WAY : seconds / WAY);
    if (isBack && share >= 1) {
      return null;
    }
    // It slows down before the jetty, and needs a moment to get going.
    const eased = isBack ? share ** 1.7 : 1 - (1 - share) ** 1.7;
    const isMoving = share > 0 && share < 1;
    const speed = isMoving ? Math.min(1, isBack ? share * 6 : (1 - share) * 5) : 0;
    const boat = drawBoat(stage, HOME, {
      name: "boat",
      share: eased,
      isBack,
      size: 1,
      speed,
      time,
      horizon: HORIZON,
    });
    if (hour.lamp > 0) {
      const { x, row, far, size } = boat;
      const light = { color: LANTERN, far: far - 0.01, alpha: 0.9 * hour.lamp };
      stage.addGlow({ x, y: row - 26 * size, radius: 4 + 16 * size, ...light, star: 1.5 });
    }
    return boat.wake;
  }

  function drawSail({ time, season, weather, hour }) {
    const share = (time % SAIL_ROUND) / SAIL_WAY;
    if (share >= 1 || !season.isWarm || weather.isStormy || hour.night > 0.4) {
      return null;
    }
    const look = { name: "sail", share, isBack: false, size: 0.8, speed: 0.3 };
    return drawBoat(stage, PAST, { ...look, time, horizon: HORIZON }).wake;
  }

  // A whale comes up for air 3 times, and dives with its tail in the air.
  function drawWhale({ seconds, seed }) {
    const across = -0.1 + 0.7 * getRandom(seed, 3);
    const away = 3.2 + 1.6 * getRandom(seed, 4);
    const breath = Math.min(3, Math.floor(seconds / 9));
    const own = seconds - breath * 9;
    const place = toPicture({ across: across + 0.05 * seconds * 0.4, away }, HORIZON);
    const pieces =
      breath < 3 ? ["whaleBlow", "whaleBack", "whaleBack"] : ["whaleBack", "whaleTail"];
    const long = breath < 3 ? 5.4 : 7;
    if (own > long) {
      return;
    }
    const piece = pieces[Math.min(pieces.length - 1, Math.floor((own / long) * pieces.length))];
    const up = step(own, 0, 0.8) * (1 - step(own, long - 1, long));
    stage.add({
      piece,
      x: place.x,
      foot: place.row,
      far: getDepth(away),
      size: 1 / away,
      stretch: Math.max(0.05, up),
      side: 1,
      alpha: Math.min(1, up * 3),
    });
  }

  // An eagle sails through the fjord on wide wings, without a beat.
  function drawEagle({ seconds, seed }) {
    const side = getRandom(seed, 5) < 0.5 ? 1 : -1;
    const x = 320 + side * (-380 + seconds * 15);
    const y = 130 + 90 * (getNoise(seconds / 13, seed) - 0.5) - 20 * Math.sin(seconds / 9);
    const lean = getNoise(seconds / 5, seed + 9) - 0.5;
    const piece = lean > 0.14 ? "eagleUp" : lean < -0.14 ? "eagleDown" : "eagle";
    stage.add({ piece, x, foot: y, far: getDepth(0.7), size: 0.9, side, turn: 0.3 * lean });
  }

  // Where a hiker is after some meters on the stairs.
  function getStep(meters) {
    const next = Math.max(
      1,
      STAIR_METERS.findIndex((sum) => sum >= meters),
    );
    const [a, b] = [STAIRS[next - 1], STAIRS[next]];
    const t = (meters - STAIR_METERS[next - 1]) / (STAIR_METERS[next] - STAIR_METERS[next - 1]);
    const between = (key) => a[key] + (b[key] - a[key]) * t;
    const foot = between("foot");
    return { x: between("x"), foot, tall: between("tall"), far: getDepth(getStairsAway(foot)) };
  }

  // 2 hikers walk down, look at the view for a while, and go on down or back up.
  function drawHikers({ time, clock, weather, hour }) {
    const round = Math.floor(time / HIKE.round);
    if (getRandom(round, 21) > getCrowd(clock) * (weather.rain > 0.5 ? 0.3 : 0.95)) {
      return;
    }
    const look = HIKE.look[0] + (HIKE.look[1] - HIKE.look[0]) * getRandom(round, 22);
    const isTurning = getRandom(round, 23) > 0.6;
    const walk = HIKE.stop / HIKE.speed;
    ["hikerA", "hikerB"].forEach((name, i) => {
      const seconds = (time % HIKE.round) - 12 * getRandom(round, 24) - 1.9 * i;
      const after = seconds - walk - look - 1.1 * i;
      let meters = Math.min(HIKE.stop, seconds * HIKE.speed);
      let pose = seconds < walk ? "down" : "look";
      if (after > 0) {
        meters = HIKE.stop + after * HIKE.speed * (isTurning ? -1 : 1);
        pose = isTurning ? "up" : "down";
      }
      if (seconds < 0 || meters < 0 || meters >= STAIRS_LENGTH) {
        return;
      }
      // Where they stop there is room for 2 side by side.
      const beside = clamp(1.6 - Math.abs(meters - HIKE.stop) * 1.1) * (i - 0.5) * 34;
      const place = getStep(meters);
      drawHiker(name, { pose, seconds, meters }, { ...place, x: place.x + beside }, hour);
    });
  }

  // A stair is a step down and a short stand on it: the body drops, and then the other foot goes.
  function drawHiker(name, { pose, seconds, meters }, { x, foot, tall, far }, hour) {
    const beat = meters / 0.36;
    let piece = `${name}-${pose}${(Math.floor(beat) % 2) + 1}`;
    let lift = Math.abs(Math.sin(beat * Math.PI)) * tall * 0.02;
    if (pose === "look") {
      const now = getRandom(Math.floor(seconds / 7), name === "hikerA" ? 1 : 2);
      piece = `${name}-${now > 0.86 ? "points" : now > 0.7 ? "shades" : "stands"}`;
      lift = 0;
    }
    const size = tall / stage.pieces[`${name}-stands`].units;
    if (hour.shadow > 0) {
      const shadow = { mode: MODE.shadow, alpha: 0.32 * hour.shadow, lean: 0.3 * tall };
      stage.add({ piece, x, foot, far: far - 0.02, order: far, size, stretch: -0.16, ...shadow });
    }
    stage.add({ piece, x, foot: foot - lift, far: far - 0.012, size });
  }

  const moments = [
    { id: "eagle", slots: 3, weight: ({ night, isRough }) => (night > 0.3 || isRough ? 0 : 1) },
    { id: "whale", slots: 2, weight: ({ night }) => (night > 0.4 ? 0 : 0.6) },
  ];

  function drawMoments({ time, hour, weather, shows }) {
    const isRough = isRoughWeather(weather);
    for (const event of getMoments(moments, time, { night: hour.night, isRough }, shows)) {
      if (event.id === "eagle") {
        drawEagle(event);
      } else {
        drawWhale(event);
      }
    }
  }

  function draw(now) {
    drawClouds(stage, CLOUDS, now);
    drawGulls(now);
    drawMoments(now);
    if (now.shows("hikers")) {
      drawHikers(now);
    }
    const wakes = [drawFishingBoat(now), drawSail(now)].filter(Boolean);
    while (wakes.length < 3) {
      wakes.push({ boat: [0, 0, 0, 0], length: 1 });
    }
    // A slow swell on the rocks, far below.
    const swell = 0.5 + 0.5 * Math.sin(now.time * 0.7) * Math.sin(now.time * 0.23 + 1);
    const water = {
      volume: 0.03 + 0.07 * swell,
      hertz: 420 + 260 * swell,
      deep: 0.1 + 0.16 * swell,
    };
    const trails = wakes.map(({ length }) => length);
    return {
      values: { uBoats: wakes.map(({ boat }) => boat), uTrails: trails },
      sounds: { water, leaves: 0.35 },
    };
  }

  return { draw };
}
