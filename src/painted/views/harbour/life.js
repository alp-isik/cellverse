// What lives in the harbour: people who come along the quay to look at the water, an old sailor who mends his net, the
// harbour cat, a crane at work, boats that pass on the far side, a rowing boat that rocks at the quay, and gulls.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway, toFloor, toPicture } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { MODE } from "../../whole/kinds.js";
import { getCrowd } from "../../whole/strolls.js";

const HORIZON = 219;
// How high we stand over the stones, in meters.
const EYE = 1.4;
const WARM = [1, 0.74, 0.38];

// The street lamps: the middle of the glass, the row of the foot, how far the light reaches, and the size of its glow.
export const LAMPS = [
  { x: 89, y: 96, foot: 300, reach: 120, glow: 30 },
  { x: 166.5, y: 165, foot: 258, reach: 62, glow: 16 },
  { x: 192.5, y: 193.5, foot: 242, reach: 36, glow: 9 },
];
// The columns of the lights along the far shore, and their row.
const SHORE_LIGHTS = [148, 176, 206, 247, 262, 291, 322, 349, 371];
const SHORE_ROW = 227.5;

const CLOUDS = [
  { piece: "cloudSoft", x: 330, y: 92, size: 1, speed: 0.5, from: 0 },
  { piece: "cloudTiny", x: 520, y: 152, size: 0.9, speed: 0.4, from: 0 },
  { piece: "cloudTower", x: 800, y: 128, size: 0.85, speed: 0.55, from: 0 },
  { piece: "streakLong", x: 130, y: 54, size: 1, speed: 0.8, from: 0.15 },
  { piece: "cloudRagged", x: 990, y: 84, size: 1, speed: 0.6, from: 0.3 },
  { piece: "streakMiddle", x: 560, y: 34, size: 1.2, speed: 0.9, from: 0.3 },
  { piece: "cloudLow", x: 690, y: 176, size: 0.9, speed: 0.4, from: 0.4 },
  { piece: "cloudTower", x: 420, y: 66, size: 1.1, speed: 0.7, from: 0.5 },
  { piece: "cloudRagged", x: 60, y: 150, size: 1.1, speed: 0.5, from: 0.55 },
];

const getAdult = (foot) => (1.74 / EYE) * (foot - HORIZON);
const getFar = (foot) => getDepth(getFloorAway(foot, HORIZON));

// Who comes along the quay. They set out behind the crates at its far end, stop near us, and go back.
const FAR_END = { x: 196, foot: 235.5 };
const VISITORS = [
  {
    name: "woman",
    stop: { x: 292, foot: 296 },
    round: 310,
    stay: [70, 150],
    share: 0.8,
    seed: 41,
  },
  {
    name: "docker",
    stop: { x: 226, foot: 312 },
    round: 270,
    stay: [40, 90],
    share: 0.75,
    seed: 52,
  },
];
// In bottoms (see floor.js) and in steps for a second.
const WALK_SPEED = 0.34;
const STEPS = 1.9;
// The old sailor sits on the far bollard from the morning to the evening. He is painted with it.
const SAILOR = { x: 301.5, foot: 265, hours: [8, 19.5] };

// Where the cat rests: on the stones or, with up, that many units higher. The poses fit the place.
const CAT_SPOTS = [
  { x: 37, foot: 277, up: 17.5, poses: ["catSleeps", "catLicks"], sleeps: true },
  { x: 112, foot: 257, up: 35, poses: ["catSits", "catSleeps"], sleeps: true },
  { x: 302, foot: 277, up: 0, poses: ["catLooks"] },
  { x: 181, foot: 264, up: 0, poses: ["catLicks", "catSits"] },
  { x: 246, foot: 284, up: 0, poses: ["catSits", "catLicks"] },
];
const CAT = { round: 170, speed: 0.55, jump: 0.45 };

// The tip of the crane, and between which rows its load goes up and down.
const CRANE = { x: 278, y: 100.5, high: 142, low: 212, far: getDepth(9.4), round: 96 };
const CABLE = [0.16, 0.18, 0.22];

// Boats that pass on the far side of the basin.
const PASSING = { row: 232, from: 60, to: 470 };
const BOATS = {
  ferry: { speed: 11, side: 1, lamp: { x: 38, y: 24 } },
  tug: { speed: 8, side: -1, lamp: { x: -2, y: 31 } },
  sail: { speed: 5, side: 1, lamp: { x: 0, y: 12 } },
};
const FOAM = [0.86, 0.93, 0.95];
const DINGHY = { x: 456, foot: 306, size: 1 };

const PERCHES = [
  { x: 88.5, y: 47, far: getFar(300), size: 1.5 },
  { x: 299, y: 241.5, far: getFar(265), size: 0.95 },
  { x: 357, y: 254.5, far: getFar(291), size: 1.3 },
  { x: 519, y: 256, far: getFar(357), size: 2.4 },
  { x: 166.5, y: 141, far: getFar(258), size: 0.8 },
  { x: 345, y: 34, far: getDepth(4.9), size: 0.7 },
];

// In the middle of summer, and all year in a hot country, they wear light clothes.
const isHot = ({ at }) => at > 0.7 && at < 1.35;

export function makeLife({ stage }) {
  const drawGulls = makeGulls(stage, {
    count: 4,
    perches: PERCHES,
    sky: { top: 30, bottom: 170, far: getDepth(4), size: 0.8 },
  });

  // Somebody or something that stands on the quay. size 1 is an adult of 60 units.
  function drawStanding(piece, { x, foot, side = 1, up = 0 }, size, now) {
    const { hour, sun } = now;
    const { units } = stage.pieces[piece];
    const far = getFar(foot);
    const look = { piece, x, foot: foot - up, size, side };
    if (hour.shadow > 0 && up === 0) {
      stage.add({
        ...look,
        far: getFar(foot + units * size * 0.2),
        order: far,
        mode: MODE.shadow,
        alpha: 0.34 * hour.shadow,
        stretch: -0.2,
        lean: (x - sun.x) * 0.1,
      });
    }
    // The wet stones mirror them.
    if (now.wet > 0.05) {
      stage.add({
        ...look,
        foot: foot + 0.5,
        far: getFar(foot + units * size),
        order: far,
        mode: MODE.mirror,
        alpha: 0.5 * now.wet,
        stretch: -1,
      });
    }
    stage.add({ ...look, far });
  }

  // On the way from the far end to a place, or back: { x, foot }. share goes from 0 to 1.
  function getOnWay(from, to, share) {
    const [a, b] = [from, to].map(({ x, foot }) => toFloor(x, foot, HORIZON));
    const { x, row } = toPicture(
      { across: mixOf(a.across, b.across, share), away: mixOf(a.away, b.away, share) },
      HORIZON,
    );
    return { x, foot: row };
  }

  function getWaySeconds(from, to, speed) {
    const [a, b] = [from, to].map(({ x, foot }) => toFloor(x, foot, HORIZON));
    return Math.hypot(a.across - b.across, a.away - b.away) / speed;
  }

  function drawVisitor({ name, stop, round, stay, share, seed }, now) {
    const { time, clock, weather, season } = now;
    const person = name + (isHot(season) ? "Warm" : "");
    const number = Math.floor(time / round);
    const isWet = weather.rain > 0.25 || weather.snow > 0.4 || weather.isStormy;
    if (getRandom(number, seed) > getCrowd(clock) * share * (isWet ? 0.3 : 1)) {
      return;
    }
    const seconds = time - number * round;
    const way = getWaySeconds(FAR_END, stop, WALK_SPEED);
    const long = stay[0] + (stay[1] - stay[0]) * getRandom(number, seed + 1);
    if (seconds > 2 * way + long) {
      return;
    }
    const isThere = seconds > way && seconds < way + long;
    const isBack = seconds >= way + long;
    const walked = isBack ? 1 - (seconds - way - long) / way : Math.min(1, seconds / way);
    const place = getOnWay(FAR_END, stop, walked);
    const size = getAdult(place.foot) / 60;
    if (isThere) {
      const isBusy = name === "woman" && getRandom(Math.floor(seconds / 11), number) > 0.66;
      drawStanding(`${person}-${isBusy ? "own" : "looks"}`, place, size, now);
      return;
    }
    // A stride, both feet side by side, and the same with the other foot.
    const beat = Math.floor(seconds * STEPS * 2) % 4;
    const piece = `${person}-${isBack ? "away" : "near"}${(beat % 2) + 1}`;
    drawStanding(piece, { ...place, side: beat < 2 ? 1 : -1 }, size, now);
  }

  function drawSailor(now) {
    const { clock, hour, weather } = now;
    const size = getAdult(SAILOR.foot) / 60;
    const isRough = weather.rain > 0.25 || weather.snow > 0.3 || weather.isStormy;
    const isThere =
      clock > SAILOR.hours[0] && clock < SAILOR.hours[1] && hour.night < 0.3 && !isRough;
    if (isThere) {
      drawStanding(isHot(now.season) ? "sailorWarm-own" : "sailor-own", SAILOR, size, now);
    }
  }

  // The cat rests, washes itself, and now and then takes another place.
  function drawCat(now) {
    const { time, hour, weather } = now;
    const isSleepy = hour.night > 0.4 || weather.rain > 0.2 || weather.snow > 0.2;
    const spots = CAT_SPOTS.filter(({ sleeps }) => !isSleepy || sleeps);
    const number = Math.floor(time / CAT.round);
    const seconds = time - number * CAT.round;
    const pick = (n) => spots[Math.floor(getRandom(n, 90) * spots.length)];
    const [from, to] = [pick(number), pick(number + 1)];
    const walk = from === to ? 0 : getWaySeconds(from, to, CAT.speed);
    const left = CAT.round - seconds;
    const sizeAt = (foot) => getAdult(foot) / 60;
    if (from === to || left > walk + 2 * CAT.jump) {
      const pose = Math.floor((time + number) / 13);
      const piece = isSleepy ? "catSleeps" : from.poses[pose % from.poses.length];
      drawStanding(piece, from, sizeAt(from.foot), now);
      return;
    }
    const share = clamp(1 - (left - CAT.jump) / walk);
    const place = getOnWay(from, to, share);
    // It jumps down from its place, and up on the next one.
    const down = clamp((walk + 2 * CAT.jump - left) / CAT.jump);
    const up = clamp(1 - left / CAT.jump);
    const height = from.up * (1 - down * down) + to.up * (1 - (1 - up) ** 2);
    const piece = Math.floor(time * 5) % 2 === 0 ? "catWalks1" : "catWalks2";
    const side = to.x < from.x ? -1 : 1;
    drawStanding(piece, { ...place, up: height, side }, sizeAt(place.foot), now);
  }

  // The crane lifts a crate, waits, and lets it down again. At night the hook hangs empty.
  function drawCrane({ time, hour, weather, getWind }) {
    const rests = hour.night > 0.5 || weather.isStormy;
    const share = (time % CRANE.round) / CRANE.round;
    const lift = step(share, 0.05, 0.4) * (1 - step(share, 0.55, 0.9));
    const isFull = share > 0.04 && share < 0.91;
    const foot = rests ? CRANE.high - 14 : CRANE.low + (CRANE.high - CRANE.low) * lift;
    const piece = isFull && !rests ? "crate" : "hook";
    const { units } = stage.pieces[piece];
    const swing = (0.4 + 1.6 * getWind(CRANE.x)) * Math.sin(time * 0.9) * ((foot - CRANE.y) / 110);
    const top = { x: CRANE.x, y: CRANE.y };
    const { far } = CRANE;
    stage.addLine(
      top,
      { x: CRANE.x + swing, y: foot - units + 0.6 },
      { width: 1, color: CABLE, far },
    );
    stage.add({ piece, x: CRANE.x + swing, foot, far, turn: swing * 0.012 });
  }

  function drawPassing({ id, seconds, seed }, now) {
    const { hour, time } = now;
    const { speed, side, lamp } = BOATS[id];
    const long = (PASSING.to - PASSING.from) / speed;
    const start = 8 * getRandom(seed, 3);
    if (seconds < start || seconds > start + long) {
      return;
    }
    const way = (seconds - start) * speed;
    const x = side > 0 ? PASSING.from + way : PASSING.to - way;
    const foot = PASSING.row + 0.3 * Math.sin(time * 1.4);
    const far = getDepth(getFloorAway(PASSING.row, HORIZON)) + 0.004;
    const { width, unit } = stage.pieces[id];
    const half = width / unit / 2;
    // The tug is painted on its way to the left, the others to the right.
    stage.add({ piece: id, x, foot, far, turn: 0.008 * Math.sin(time * 1.1) });
    for (let i = 0; i < 4; i++) {
      const from = x - side * half * (0.9 - 0.15 * i) - side * i * 11;
      const wide = (9 - 1.5 * i) * (0.7 + 0.5 * getNoise(time * 1.6, i));
      stage.addLine(
        { x: from, y: foot - 0.1 + 0.35 * (i % 2) },
        { x: from - side * wide, y: foot - 0.1 + 0.35 * (i % 2) },
        { width: 0.6, color: FOAM, far: far - 0.004, alpha: 0.8 - 0.17 * i },
      );
    }
    if (hour.lamp > 0) {
      const light = { color: WARM, far: far - 0.01, alpha: 0.8 * hour.lamp };
      stage.addGlow({ x: x + lamp.x, y: foot - lamp.y, radius: 7, ...light, star: 1.4 });
    }
  }

  // The rowing boat rocks at the quay: bow and stern in turn.
  function drawDinghy({ time, season, getWind }) {
    const { x, size } = DINGHY;
    const rough = 0.6 + getWind(x);
    const foot = DINGHY.foot + 0.9 * rough * Math.sin(time * 1.25);
    const turn = 0.014 * rough * Math.sin(time * 1.25 + 1.3);
    const far = getFar(DINGHY.foot + 3);
    // It lies at a slant, so its mirror image is not simply upside down: its side shows again under it, broken by the
    // waves, in its own shade.
    const under = { piece: "dinghy", x, size, turn, far: far + 0.002 };
    stage.add({ ...under, foot: foot + 10, mode: MODE.mirror, alpha: 0.42 });
    stage.add({ ...under, foot: foot + 4.5, mode: MODE.shadow, alpha: 0.4 });
    stage.add({ piece: "dinghy", x, size, foot, far, turn, snow: season.snow });
    // Small rings run out from its side.
    for (let i = 0; i < 3; i++) {
      const share = (time * 0.3 + i / 3) % 1;
      const left = { x: x - 14 + 9 * i, y: DINGHY.foot - 9 + 4 * i + 5 * share };
      stage.addLine(
        left,
        { x: left.x + 22 - 8 * share, y: left.y + 5 },
        {
          width: 0.55,
          color: FOAM,
          far: far - 0.004,
          alpha: 0.4 * (1 - share) * Math.min(1, share * 5),
        },
      );
    }
  }

  function drawLamps({ hour, season }) {
    if (hour.lamp > 0) {
      for (const { x, y, foot, glow } of LAMPS) {
        const light = { color: WARM, far: getFar(foot) - 0.01, alpha: 0.95 * hour.lamp };
        stage.addGlow({ x, y, radius: glow, ...light, star: 1.2 });
      }
      for (const [i, x] of SHORE_LIGHTS.entries()) {
        const light = { color: WARM, far: getDepth(24), alpha: 0.9 * hour.lamp };
        stage.addGlow({
          x,
          y: SHORE_ROW - 3 - 2 * getRandom(i, 4),
          radius: 3.4,
          ...light,
          star: 2,
        });
      }
    }
    if (season.at > 2.9) {
      drawChain(hour);
    }
  }

  // In deep winter a chain of small lights hangs between the lamps.
  function drawChain({ lamp }) {
    // It is tied under the glass.
    const ends = LAMPS.map(({ x, y, foot }) => ({ x, y: y + 0.155 * (foot - HORIZON), foot }));
    for (let i = 1; i < ends.length; i++) {
      const [a, b] = [ends[i - 1], ends[i]];
      const bulbs = 13;
      const at = (n) => {
        const t = n / bulbs;
        const foot = 1 / mixOf(1 / (a.foot - HORIZON), 1 / (b.foot - HORIZON), t);
        // Seen from here, the far half of the chain is shorter.
        const s =
          (1 / foot - 1 / (a.foot - HORIZON)) / (1 / (b.foot - HORIZON) - 1 / (a.foot - HORIZON));
        const near = foot / (a.foot - HORIZON);
        const share = (1 - near) / (1 - (b.foot - HORIZON) / (a.foot - HORIZON));
        return {
          x: mixOf(a.x, b.x, share),
          y: mixOf(a.y, b.y, share) + foot * 0.62 * s * (1 - s),
          far: getFar(HORIZON + foot) - 0.012,
          size: foot / 81,
        };
      };
      for (let n = 0; n < bulbs; n++) {
        const [from, to] = [at(n), at(n + 1)];
        stage.addLine(from, to, { width: 0.6 * from.size + 0.15, color: CABLE, far: from.far });
        if (n > 0) {
          const y = from.y + 1.5 * from.size;
          const light = { color: WARM, far: from.far - 0.002, alpha: 0.35 + 0.6 * lamp };
          stage.addGlow({
            x: from.x,
            y,
            radius: 1.5 + 5 * from.size * (0.4 + 0.6 * lamp),
            ...light,
            star: 2,
          });
        }
      }
    }
  }

  const moments = [
    { id: "ferry", slots: 1, weight: ({ isRough }) => (isRough ? 0.5 : 2) },
    { id: "tug", slots: 2, weight: () => 1.2 },
    { id: "sail", slots: 3, weight: ({ isRough, night }) => (isRough || night > 0.4 ? 0 : 1.4) },
  ];

  // How wet the stones are: rain, dew at night and in the morning, and a few damp places by day.
  function getWet({ hour, weather }) {
    const dew = 0.1 + 0.55 * Math.max(hour.night, 0.85 * hour.lowSun) + 0.15 * weather.cover;
    return clamp(Math.max(weather.rain * 1.4, dew, 0.5 * weather.fog, 0.6 * weather.snow));
  }

  function draw(state) {
    const now = { ...state, wet: getWet(state) };
    const { time, hour, weather } = now;
    const isRough = weather.rain > 0.3 || weather.snow > 0.3 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawGulls(now);
    drawCrane(now);
    for (const event of getMoments(moments, time, { night: hour.night, isRough })) {
      drawPassing(event, now);
    }
    drawDinghy(now);
    VISITORS.forEach((visitor) => drawVisitor(visitor, now));
    drawSailor(now);
    drawCat(now);
    drawLamps(now);
    // Small waves clap against the wall of the quay.
    const clap = 0.5 + 0.5 * Math.sin(time * 1.25) * Math.sin(time * 0.37 + 2);
    const water = { volume: 0.02 + 0.06 * clap, hertz: 380 + 320 * clap, deep: 0.05 + 0.09 * clap };
    return {
      values: {
        uWet: now.wet,
        uPosts: LAMPS.map(({ x, foot }, i) => [x, foot, 1 - 0.12 * i]),
        uShoreLights: SHORE_LIGHTS,
        uShoreRow: SHORE_ROW + 1,
      },
      sounds: { water, leaves: 0.15 },
    };
  }

  return { draw };
}

function mixOf(a, b, share) {
  return a + (b - a) * share;
}
