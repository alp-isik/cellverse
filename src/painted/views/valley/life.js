// What lives in the mountain valley: the spray of the waterfall, cows on the slope, hikers and a packhorse on the path, a
// marmot, ibex on a ledge, an eagle, a paraglider, smoke over the hut, and skiers when the snow is deep.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { makeStrolls } from "../../whole/strolls.js";
import { makeWalkers } from "../../whole/walkers.js";

const HORIZON = 23;
// How high we stand over the floor that the slope is, in meters.
const EYE = 12.6;
const WARM = [1, 0.76, 0.4];
const ADULT = 1.74;

const getAdult = (foot) => (ADULT / EYE) * (foot - HORIZON);
const getFar = (foot) => getDepth(getFloorAway(foot, HORIZON));

const CLOUDS = [
  { piece: "cloudSoft", x: 420, y: 66, size: 0.9, speed: 0.5, from: 0 },
  { piece: "cloudTiny", x: 560, y: 100, size: 0.8, speed: 0.4, from: 0 },
  { piece: "cloudTower", x: 900, y: 84, size: 0.7, speed: 0.55, from: 0 },
  { piece: "streakLong", x: 200, y: 26, size: 0.9, speed: 0.8, from: 0.15 },
  { piece: "cloudRagged", x: 700, y: 52, size: 0.9, speed: 0.6, from: 0.3 },
  { piece: "streakMiddle", x: 1000, y: 18, size: 1.1, speed: 0.9, from: 0.3 },
  { piece: "cloudLow", x: 330, y: 118, size: 0.8, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 620, y: 40, size: 1, speed: 0.7, from: 0.5 },
];

// The waterfall: the rows where it leaves the edge and where it lands, and its middle there.
const FALL = { top: 45, foot: 275.8, x: 117, speed: 3.6, far: getDepth(8) };
const PUFFS = 20;

const BANKS = [
  { x: 60, foot: 214, size: 1.1 },
  { x: 215, foot: 236, size: 1.3 },
  { x: 150, foot: 256, size: 1.2 },
  { x: 285, foot: 209, size: 1 },
  { x: 95, foot: 178, size: 0.8 },
];

// The path from the stream up to the hut: x and the row of the feet.
const PATH = [
  { x: 214, foot: 315 },
  { x: 268, foot: 301 },
  { x: 319, foot: 287 },
  { x: 293, foot: 278 },
  { x: 256, foot: 269.5 },
  { x: 292, foot: 257 },
  { x: 375, foot: 232 },
  { x: 429, foot: 216.5 },
  { x: 477, foot: 204 },
  { x: 443, foot: 195 },
  { x: 412, foot: 191 },
  { x: 450, foot: 178 },
  { x: 500, foot: 165 },
  { x: 467, foot: 156 },
  { x: 429, foot: 150.5 },
  { x: 470, foot: 139 },
  { x: 521, foot: 127.5 },
  { x: 500, foot: 122 },
  { x: 477, foot: 118 },
  { x: 500, foot: 109.5 },
  { x: 531, foot: 101 },
];
// How many meters somebody has gone at each point.
const PATH_METERS = PATH.reduce((sums, { x, foot }, i) => {
  if (i === 0) {
    return [0];
  }
  const before = PATH[i - 1];
  const adult = (getAdult(foot) + getAdult(before.foot)) / 2;
  return [...sums, sums[i - 1] + (Math.hypot(x - before.x, foot - before.foot) / adult) * ADULT];
}, []);
const PATH_LENGTH = PATH_METERS.at(-1);

function getPathPlace(meters) {
  const next = Math.max(
    1,
    PATH_METERS.findIndex((sum) => sum >= meters),
  );
  const [a, b] = [PATH[next - 1], PATH[next]];
  const t = clamp((meters - PATH_METERS[next - 1]) / (PATH_METERS[next] - PATH_METERS[next - 1]));
  const foot = a.foot + (b.foot - a.foot) * t;
  return {
    x: a.x + (b.x - a.x) * t,
    foot,
    adult: getAdult(foot),
    far: getFar(foot),
    side: b.x > a.x ? 1 : -1,
    // They come and go behind the boulder at the stream and behind the wall of the hut.
    alpha: clamp(Math.min(meters, PATH_LENGTH - meters) * 1.2),
  };
}

const ROUTE = {
  length: PATH_LENGTH,
  at: getPathPlace,
  parties: ["dad", "woman", "olderCouple", "family", "dogMan", "boy", "dogWalkers"],
  stops: [{ at: 17, wait: [15, 45] }],
  share: 0.85,
};
// A man leads a packhorse up to the hut and down again: how often, in seconds, and how fast.
const PACK = { round: 520, speed: 0.95, share: 0.7, behind: 3.1 };

// Where the cows graze. Each one stays around its place.
const COWS = [
  { x: 408, foot: 296 },
  { x: 470, foot: 264 },
  { x: 552, foot: 222 },
  { x: 600, foot: 170 },
  { x: 258, foot: 331 },
];
const COW_SLICE = 46;
const COW_WALK = 11;

const MARMOT = { x: 311, foot: 313, far: getFar(326) - 0.004 };
const IBEX = [
  { x: 432, foot: 82, side: -1 },
  { x: 447, foot: 78, side: 1 },
];
const CHIMNEY = { x: 582.5, y: 60, far: getFar(90) - 0.004 };
const VILLAGE = [
  { x: 304.5, y: 166 },
  { x: 309, y: 164.5 },
  { x: 318.5, y: 154 },
  { x: 324, y: 165 },
  { x: 328, y: 165.5 },
];

// The run of a skier over the slope: from the upper right down to the lower middle.
const SKI = { round: 34, seconds: 15, from: { x: 634, foot: 112 }, to: { x: 236, foot: 336 } };
const TRACK = [0.48, 0.6, 0.84];

export function makeLife({ stage, art, screen }) {
  const strolls = makeStrolls([ROUTE], { man: "hikerMan", woman: "hikerWoman" });
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // An animal or a person on the slope, with a small shadow. size 1 is an adult of 60 units.
  function drawOnSlope(piece, { x, foot, side = 1, alpha = 1, up = 0 }, now, turn = 0) {
    const size = getAdult(foot) / 60;
    const far = getFar(foot);
    const { hour, sun } = now;
    const look = { piece, x, size, side };
    if (hour.shadow > 0) {
      stage.add({
        ...look,
        foot,
        far: getFar(foot + stage.pieces[piece].units * size * 0.2),
        order: far,
        mode: MODE.shadow,
        alpha: 0.36 * hour.shadow * alpha,
        stretch: -0.2,
        lean: (x - sun.x) * 0.03,
      });
    }
    stage.add({ ...look, foot: foot - up, far, alpha, turn });
  }

  // Clouds of fine drops rise from the foot of the fall and drift with the wind.
  function drawSpray({ time, season, getWind }) {
    const wind = getWind(FALL.x);
    for (let i = 0; i < PUFFS; i++) {
      const long = 3.4 + 2.6 * getRandom(i, 1);
      const turn = time / long + getRandom(i, 2);
      const share = turn - Math.floor(turn);
      const seed = Math.floor(turn) * 13 + i;
      const x = FALL.x + 30 * (getRandom(seed, 3) - 0.5) * (0.4 + share) + 26 * wind * share;
      stage.add({
        piece: i % 3 === 0 ? "cloudRagged" : "cloudSoft",
        x,
        foot: FALL.foot + 7 - (10 + 34 * getRandom(seed, 4)) * share,
        far: FALL.far,
        mode: MODE.cloud,
        size: (0.2 + 0.62 * share) * (0.8 + 0.4 * getRandom(seed, 5)),
        alpha: 0.62 * Math.min(1, share * 5) * (1 - share) * (1 - 0.6 * season.ice),
      });
    }
  }

  // Early in the morning thin banks of mist hang before the shady wall, and go when it gets warm.
  function drawMist({ time, clock, weather, getWind }) {
    const calm = clamp(1.3 - getWind(200)) * (1 - weather.rain);
    const amount = step(clock, 3.5, 5.5) * (1 - step(clock, 8, 10)) * calm;
    if (amount === 0) {
      return;
    }
    BANKS.forEach(({ x, foot, size }, i) => {
      const drift = 16 * Math.sin(time / 31 + i * 1.9);
      stage.add({
        piece: i % 2 === 0 ? "streakLong" : "streakMiddle",
        x: x + drift,
        foot: foot + 2 * Math.sin(time / 23 + i),
        far: getDepth(6.5 + i * 0.1),
        mode: MODE.cloud,
        size,
        alpha: 0.42 * amount,
      });
    });
  }

  // Smoke over the hut: in the cold all day, else when they cook.
  function drawSmoke({ time, clock, season, getWind }) {
    const cooks = [7, 12, 18.5].some((hour) => Math.abs(clock - hour) < 1.1);
    if (season.isWarm && !cooks) {
      return;
    }
    const wind = getWind(CHIMNEY.x);
    for (let i = 0; i < 7; i++) {
      const share = (time / 7 + i / 7) % 1;
      stage.add({
        piece: "cloudTiny",
        x: CHIMNEY.x + (4 + 30 * wind) * share + 2 * Math.sin(time * 0.7 + i * 2 + share * 4),
        foot: CHIMNEY.y + 1 - 26 * share,
        far: CHIMNEY.far,
        mode: MODE.cloud,
        size: 0.05 + 0.2 * share,
        alpha: 0.6 * Math.min(1, share * 8) * (1 - share),
      });
    }
  }

  function drawPeople(now) {
    const { time, clock, season, weather } = now;
    const isWet = weather.rain > 0.3 || weather.snow > 0.3 || weather.isStormy;
    // The path is under the snow in deep winter.
    if (season.snow > 0.5) {
      return;
    }
    for (const actor of strolls.getActors({ time, clock, isCold: !season.isWarm, isWet })) {
      walkers.draw(actor);
      if (actor.owner) {
        walkers.drawLeash(actor.owner, actor);
      }
    }
    if (!isWet) {
      drawPackhorse(now);
    }
  }

  function drawPackhorse({ time, clock, season }) {
    const number = Math.floor(time / PACK.round);
    const isDay = clock > 7.5 && clock < 18.5;
    if (!isDay || getRandom(number, 33) > PACK.share) {
      return;
    }
    const walked = (time - number * PACK.round - 6) * PACK.speed;
    if (walked < 0 || walked > PATH_LENGTH + PACK.behind) {
      return;
    }
    const isDown = number % 2 === 1;
    const at = (meters) => {
      const place = getPathPlace(isDown ? PATH_LENGTH - meters : meters);
      return { ...place, side: place.side * (isDown ? -1 : 1) };
    };
    const man = {
      name: "hikerMan",
      pose: "walk",
      clothes: 2,
      isCold: !season.isWarm,
      meters: walked,
      ...at(Math.min(walked, PATH_LENGTH)),
    };
    walkers.draw(man);
    const behind = walked - PACK.behind;
    if (behind < 0 || behind > PATH_LENGTH) {
      return;
    }
    const horse = at(behind);
    const size = horse.adult / 60;
    const isWide = Math.floor(walked / 0.55) % 2 === 0;
    const { units, width, unit } = stage.pieces.horseWalks1;
    stage.add({
      piece: isWide ? "horseWalks1" : "horseWalks2",
      x: horse.x,
      foot: horse.foot,
      far: horse.far,
      size,
      side: horse.side,
      alpha: horse.alpha,
    });
    // The rope from his hand to the halter hangs a bit.
    const hand = walkers.getHand(man);
    const head = {
      x: horse.x + horse.side * (width / unit / 2) * 0.86 * size,
      y: horse.foot - units * 0.68 * size,
    };
    const middle = { x: (hand.x + head.x) / 2, y: Math.max(hand.y, head.y) + 0.06 * horse.adult };
    const rope = {
      width: 0.5,
      color: [0.5, 0.38, 0.24],
      far: horse.far - 0.002,
      alpha: horse.alpha,
    };
    stage.addLine(hand, middle, rope);
    stage.addLine(middle, head, rope);
  }

  // They graze, look up, and take some steps. At noon and at night they lie down.
  function drawCows(now) {
    const { time, clock, season, weather, hour } = now;
    if (season.at < 0.45 || season.at > 2.15 || season.snow > 0.1) {
      return;
    }
    COWS.forEach(({ x, foot }, i) => {
      const slice = Math.floor(time / COW_SLICE + getRandom(i, 1));
      const seconds = (time / COW_SLICE + getRandom(i, 1) - slice) * COW_SLICE;
      const getAcross = (n) => 34 * (getRandom(n, i + 50) - 0.5) * (getAdult(foot) / 30);
      const [from, to] = [getAcross(slice), getAcross(slice + 1)];
      const rests = hour.night > 0.4 || (Math.abs(clock - 12.8) < 1 && getRandom(i, 2) > 0.45);
      const isWalking = !rests && seconds < COW_WALK;
      const share = rests ? 0 : clamp(seconds / COW_WALK);
      const across = from + (to - from) * share;
      const looks =
        getRandom(Math.floor(time / 9 + i * 0.4), i) > (weather.rain > 0.3 ? 0.4 : 0.72);
      const isWide = Math.floor(time * 1.7 + i) % 2 === 0;
      const steps = isWide ? "cowWalks1" : "cowWalks2";
      const piece = rests ? "cowLies" : isWalking ? steps : looks ? "cowLooks" : "cowGrazes";
      // The lines of the slope climb to the right. The painted cow looks to the left.
      drawOnSlope(
        piece,
        { x: x + across, foot: foot - 0.24 * across, side: to > from ? -1 : 1 },
        now,
      );
    });
  }

  // It sits up on its stone and looks around, whistles, and is gone in its hole when somebody comes.
  function drawMarmot({ time, season, hour, weather }) {
    if (!season.isWarm || hour.night > 0.3 || weather.rain > 0.3 || weather.isStormy) {
      return;
    }
    const round = 74;
    const number = Math.floor(time / round);
    const seconds = time - number * round;
    if (getRandom(number, 71) > 0.75) {
      return;
    }
    const stay = 38 + 20 * getRandom(number, 72);
    const run = 1.3;
    const isLeaving = seconds > stay;
    const share = isLeaving ? 1 - (seconds - stay) / run : Math.min(1, seconds / run);
    if (share <= 0) {
      return;
    }
    const rests = getRandom(Math.floor(seconds / 8), number) > 0.6;
    const piece = share < 1 ? "marmotRuns" : rests ? "marmotLies" : "marmotSits";
    const hop = share < 1 ? 1.4 * Math.abs(Math.sin(seconds * 14)) : 0;
    const side =
      share < 1 ? (isLeaving ? -1 : 1) : getRandom(Math.floor(seconds / 11), 3) > 0.5 ? 1 : -1;
    stage.add({
      piece,
      x: MARMOT.x - 22 * (1 - share),
      foot: MARMOT.foot + 5 * (1 - share) - hop,
      far: MARMOT.far,
      size: 0.72,
      side,
      alpha: clamp(share * 6),
    });
  }

  function drawIbex({ time, hour }) {
    if (hour.night > 0.6) {
      return;
    }
    IBEX.forEach(({ x, foot, side }, i) => {
      const eats = getRandom(Math.floor(time / 13 + i * 0.5), i + 5) > 0.45;
      const far = getDepth(9);
      stage.add({ piece: eats ? "ibexEats" : "ibex", x, foot, far, size: 0.2 - 0.03 * i, side });
    });
  }

  // One turn after the other down the slope, with a fresh track behind.
  function drawSkiers(now) {
    const { time, season, hour, weather } = now;
    if (season.snow < 0.75 || hour.night > 0.2 || weather.isStormy) {
      return;
    }
    const number = Math.floor(time / SKI.round);
    if (getRandom(number, 44) > 0.8) {
      return;
    }
    const seconds = time - number * SKI.round;
    const seed = getRandom(number, 45);
    const getPlace = (when) => {
      const share = when / SKI.seconds;
      const foot = SKI.from.foot + (SKI.to.foot - SKI.from.foot) * share;
      const wide = getAdult(foot) * 1.5;
      return {
        x: SKI.from.x + (SKI.to.x - SKI.from.x) * share + wide * Math.sin(when * 2.1 + seed * 6),
        foot,
      };
    };
    const fades = 9;
    for (let back = 0; back < fades; back += 0.22) {
      const when = seconds - back;
      if (when < 0.22 || when > SKI.seconds) {
        continue;
      }
      const [from, to] = [getPlace(when - 0.22), getPlace(when)];
      const size = getAdult(to.foot) / 40;
      for (const aside of [-0.7, 0.7]) {
        stage.addLine(
          { x: from.x + aside * size, y: from.foot },
          { x: to.x + aside * size, y: to.foot },
          {
            width: 0.7 * size,
            color: TRACK,
            far: getFar(to.foot),
            alpha: 0.7 * (1 - back / fades),
          },
        );
      }
    }
    if (seconds > SKI.seconds) {
      return;
    }
    const way = getPlace(seconds + 0.1).x - getPlace(seconds).x;
    const piece = way > 0.5 ? "skiTurnsRight" : way < -1.6 ? "skiTurnsLeft" : "skiGlides";
    const alpha = clamp(Math.min(seconds, SKI.seconds - seconds) * 3);
    drawOnSlope(piece, { ...getPlace(seconds), alpha }, now);
  }

  function drawEagle({ seconds, seed }) {
    const turn = seconds * 0.16 + seed;
    const x = 300 + 150 * Math.cos(turn) + 20 * getNoise(seconds / 7, seed);
    const y = 118 + 26 * Math.sin(turn) - 26 * clamp(seconds / 60);
    const side = Math.sin(turn) > 0 ? -1 : 1;
    const isTurning = Math.abs(Math.cos(turn)) > 0.8;
    const alpha = clamp(Math.min(seconds, 76 - seconds) / 2);
    stage.add({
      piece: isTurning ? "eagleTurns" : "eagle",
      x,
      foot: y,
      far: getDepth(5),
      size: 0.42 + 0.1 * Math.sin(turn),
      side,
      alpha,
    });
  }

  // Somebody sails from the right wall over the valley and lands far below.
  function drawParaglider({ seconds, seed }) {
    const x = 470 - 3.6 * seconds + 14 * Math.sin(seconds * 0.21 + seed);
    const y = 96 + 1.1 * seconds + 5 * Math.sin(seconds * 0.4);
    const turn = 0.12 * Math.sin(seconds * 0.4 + 1);
    const alpha = clamp(Math.min(seconds, 70 - seconds) / 2);
    stage.add({ piece: "paraglider", x, foot: y, far: getDepth(6), size: 0.52, turn, alpha });
  }

  const moments = [
    { id: "eagle", slots: 3, weight: ({ night, isRough }) => (night > 0.2 || isRough ? 0 : 1.4) },
    {
      id: "paraglider",
      slots: 3,
      weight: ({ night, isRough, isWarm }) => (night > 0.1 || isRough || !isWarm ? 0 : 1.2),
    },
  ];

  function drawLights({ hour }) {
    if (hour.lamp <= 0) {
      return;
    }
    for (const { x, y } of VILLAGE) {
      const light = { color: WARM, far: getDepth(28), alpha: 0.9 * hour.lamp };
      stage.addGlow({ x, y, radius: 2.6, ...light, star: 2 });
    }
    const hut = { color: WARM, far: getFar(90) - 0.004, alpha: 0.6 * hour.lamp };
    stage.addGlow({ x: 579, y: 83, radius: 13, ...hut, star: 0.4 });
  }

  // The lower the sun, the higher the shade of the mountains climbs. The peaks have the light last.
  function getShade({ hour, sun }) {
    if (!sun.isSun) {
      return [0, 0];
    }
    const row = 40 + 420 * clamp((sun.height - 2) / 24);
    return [row, 0.85 * hour.beams * (1 - step(sun.height, 22, 28))];
  }

  // Much water when the snow melts, less in a dry summer and in the frost.
  function getFlow({ season, weather }) {
    const melt = 1 - step(season.at, 0.3, 1.1);
    return clamp(0.82 + 0.2 * melt + 0.16 * weather.rain - 0.12 * season.snow);
  }

  function draw(now) {
    const { time, hour, weather, season } = now;
    const isRough = weather.rain > 0.3 || weather.snow > 0.3 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawSpray(now);
    drawMist(now);
    drawSmoke(now);
    drawIbex(now);
    drawCows(now);
    drawMarmot(now);
    drawPeople(now);
    drawSkiers(now);
    const state = { night: hour.night, isRough, isWarm: season.isWarm };
    for (const event of getMoments(moments, time, state)) {
      if (event.id === "eagle") {
        drawEagle(event);
      } else {
        drawParaglider(event);
      }
    }
    drawLights(now);
    // The fall never stops, and it is loud.
    const roar = getNoise(time * 1.7, 4);
    const water = { volume: 0.12 + 0.05 * roar, hertz: 620 + 380 * roar, deep: 0.12 };
    return {
      values: {
        uFall: [FALL.top, FALL.foot, FALL.speed, getFlow(now)],
        uBehind: [0.13, 0.21, 0.34],
        uShade: getShade(now),
      },
      sounds: { water, leaves: 0.35 },
    };
  }

  return { draw };
}
