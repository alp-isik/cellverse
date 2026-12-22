// What lives on the rice steps: a woman who sets seedlings, a farmer with his hoe, people on the dikes, a water buffalo,
// ducks that swim in the fields, egrets, butterflies, a scarecrow, and mist that climbs out of the forest. It follows from
// the clock alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { makeStanding } from "../../whole/standing.js";
import { makeFloorWay, makeStrolls } from "../../whole/strolls.js";
import { makeWalkers } from "../../whole/walkers.js";

const HORIZON = 10;
// How high we stand over the floor that the steps are, in meters.
const EYE = 14.9;
const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.74, 0.38];
const FIREFLY = [0.8, 1, 0.42];
const DROP = [0.8, 0.9, 1];
const WAKE = [0.86, 0.94, 0.98];
// Where the level sky begins, for what mirrors in the water: see uMirror in shaders/pond.js.
const MIRROR = [35, 0.1, 0];

const CLOUDS = [
  { piece: "cloudSoft", x: 300, y: 27, size: 0.42, speed: 0.3, from: 0 },
  { piece: "cloudTiny", x: 560, y: 22, size: 0.6, speed: 0.3, from: 0 },
  { piece: "cloudTower", x: 800, y: 33, size: 0.4, speed: 0.32, from: 0 },
  { piece: "streakLong", x: 180, y: 12, size: 0.6, speed: 0.5, from: 0.15 },
  { piece: "cloudRagged", x: 980, y: 26, size: 0.5, speed: 0.36, from: 0.3 },
  { piece: "cloudLow", x: 460, y: 34, size: 0.5, speed: 0.28, from: 0.4 },
];

const toUnits = (points) => points.map(([x, y]) => ({ x: x / 2.4, foot: (y - 78) / 2.4 }));
// The tops of the dikes that people walk on, in pixels of the painting. Each way starts and ends behind plants, behind a
// tree or outside the picture.
const BIG_DIKE = toUnits([
  ...[
    [414, 842],
    [440, 806],
    [480, 772],
    [540, 746],
    [620, 724],
    [700, 706],
    [800, 690],
    [900, 668],
  ],
  ...[
    [980, 646],
    [1026, 616],
    [1030, 596],
    [1008, 566],
    [960, 552],
    [915, 540],
    [906, 522],
    [930, 502],
  ],
  ...[
    [985, 497],
    [1040, 512],
    [1092, 524],
  ],
]);
const FRONT_DIKE = toUnits([
  ...[
    [712, 922],
    [760, 902],
    [830, 884],
    [900, 866],
    [955, 838],
    [1000, 796],
    [1080, 767],
    [1200, 746],
  ],
  ...[
    [1330, 722],
    [1400, 706],
    [1440, 700],
  ],
]);
const LEFT_DIKE = toUnits([
  ...[
    [312, 768],
    [340, 768],
    [400, 747],
    [480, 722],
    [560, 700],
    [650, 680],
    [740, 658],
    [810, 638],
  ],
  ...[
    [856, 620],
    [866, 604],
    [846, 584],
    [790, 564],
    [700, 553],
    [600, 548],
    [480, 541],
    [400, 532],
  ],
  ...[
    [320, 512],
    [262, 492],
    [236, 468],
    [250, 446],
    [300, 430],
    [370, 420],
    [428, 404],
    [434, 388],
  ],
  ...[
    [400, 374],
    [330, 369],
  ],
]);
const LAST_DIKE = toUnits([
  ...[
    [1076, 948],
    [1150, 912],
    [1230, 880],
    [1300, 848],
    [1350, 812],
    [1420, 786],
    [1548, 762],
  ],
]);

const makeRoute = (points, more) => ({ ...makeFloorWay(points, HORIZON, EYE), ...more });
const ROUTES = [
  makeRoute(LEFT_DIKE, { parties: ["boy", "woman", "dogMan"], share: 0.7 }),
  makeRoute(LAST_DIKE, { parties: ["olderWoman", "woman", "boy"], share: 0.4 }),
];
// The 2 farmers on their way, each on a dike of their own.
const WAYS = {
  planter: {
    way: makeRoute(FRONT_DIKE),
    pieces: ["planter1", "planter2"],
    speed: 1.1,
    round: 230,
    share: 0.75,
  },
  farmer: {
    way: makeRoute(BIG_DIKE),
    pieces: ["farmer1", "farmer2"],
    speed: 1.2,
    round: 260,
    share: 0.8,
  },
};
const STRIDE = 0.62;

// Work in the cool hours of the morning and of the afternoon, rest at noon.
const WORK = [
  [6.2, 11],
  [14, 17.8],
];
const PLANTING = { x: 584, foot: 288, away: 46, round: 300 };
const HOEING = { x: 250, foot: 270.5 };
const RESTING = { x: 446, foot: 187, hours: [11.4, 13.6] };
const FADE_HOURS = 0.006;

const BUFFALO = [
  { x: 334, foot: 278 },
  { x: 392, foot: 262 },
];
const DUCKS = { count: 7, x: 478, foot: 309, wide: 34, high: 13 };
const EGRETS = [
  { x: 470, foot: 246 },
  { x: 164, foot: 171 },
  { x: 612, foot: 283 },
  { x: 86, foot: 154 },
  { x: 370, foot: 219 },
  { x: 215, foot: 151 },
];
const EGRET = { count: 3, round: 130, speed: 46 };
const SCARECROW = { x: 306, foot: 238 };
const FLOWERS = [
  { x: 566, y: 176 },
  { x: 436, y: 186 },
  { x: 610, y: 236 },
  { x: 508, y: 262 },
];
const CHIMNEY = { x: 478, y: 121 };
// The tips of the banana leaves, where the rain runs together and drips.
const LEAF_TIPS = [
  { x: 78, y: 203 },
  { x: 134, y: 218 },
  { x: 112, y: 306 },
  { x: 171, y: 317 },
  { x: 60, y: 296 },
  { x: 236, y: 342 },
];
export function makeLife({ stage, art, screen }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE, lean: 0.02 });
  const strolls = makeStrolls(ROUTES, {
    woman: "fieldWoman",
    man: "fieldMan",
    olderBoy: "fieldBoy",
  });
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // How much of the work goes on at an hour, for the slow change at its start and its end.
  const getShare = ([from, to], clock) => clamp(Math.min(clock - from, to - clock) / FADE_HOURS);
  const getWork = (clock) => Math.max(...WORK.map((hours) => getShare(hours, clock)));

  // She sets one seedling after the other, takes a step, and stands up now and then.
  function drawPlanting(now) {
    const { time, clock, season } = now;
    const alpha = getWork(clock);
    if (alpha === 0 || season.dry > 0.35) {
      return;
    }
    const part = (time % PLANTING.round) / PLANTING.round;
    // Along her row and back.
    const share = part < 0.5 ? part * 2 : 2 - part * 2;
    const steps = Math.floor(share * 26);
    const x = PLANTING.x - PLANTING.away * (steps / 26);
    const foot = PLANTING.foot + 3.4 * (steps / 26);
    const rests = getRandom(Math.floor(time / 9), 14) > 0.82;
    const isLow = Math.floor(time / 0.9) % 2 === 0;
    const piece = rests ? "planter" : isLow ? "planterLow" : "planterHigh";
    floor.draw(
      piece,
      { x, foot, alpha, swim: rests ? 0.05 : 0.07, side: part < 0.5 ? -1 : 1 },
      now,
    );
  }

  function drawFarmer(now) {
    const { time, clock, weather } = now;
    const noon = getShare(RESTING.hours, clock);
    if (noon > 0 && weather.rain < 0.3) {
      const { x, foot } = RESTING;
      floor.draw("farmerDrinks", { x, foot, alpha: noon, side: -1 }, now);
    }
    const alpha = getWork(clock);
    // He mends the dike: up, down, up. Then he looks at it.
    if (alpha > 0 && weather.rain < 0.6) {
      const rests = getRandom(Math.floor(time / 11), 15) > 0.72;
      const beat = (time / 1.7) % 1;
      const piece = rests ? "farmer" : beat < 0.45 ? "hoeUp" : "hoeDown";
      floor.draw(piece, { ...HOEING, alpha }, now);
    }
  }

  // Now and then one of them comes home or goes out over a dike, in the early morning and in the evening.
  function drawWays(now) {
    const { time, clock, hour, weather } = now;
    const isOut = clock > 5.4 && clock < 18.6 && hour.night < 0.6 && !weather.isStormy;
    if (!isOut || getWork(clock) > 0) {
      return;
    }
    Object.entries(WAYS).forEach(([name, { way, pieces, speed, round, share }], i) => {
      const number = Math.floor(time / round);
      const isResting = name === "farmer" && getShare(RESTING.hours, clock) > 0;
      if (isResting || getRandom(number, 16 + i) > share) {
        return;
      }
      const meters = (time - number * round) * speed;
      if (meters > way.length) {
        return;
      }
      const isBack = number % 2 === 1;
      const { x, foot, side } = way.at(isBack ? way.length - meters : meters);
      const piece = pieces[Math.floor(meters / STRIDE) % 2];
      const alpha = clamp(Math.min(meters, way.length - meters) / 0.8);
      floor.draw(piece, { x, foot, side: isBack ? -side : side, alpha }, now);
    });
  }

  function drawPeople(now) {
    const { time, clock, weather } = now;
    const isWet = weather.rain > 0.3 || weather.isStormy;
    for (const actor of strolls.getActors({ time, clock, isCold: false, isWet })) {
      walkers.draw(actor, { shadow: 0.25 * now.hour.shadow });
      if (actor.owner) {
        walkers.drawLeash(actor.owner, actor);
      }
    }
  }

  // It grazes, looks at us, and at noon it lies in the mud.
  function drawBuffalo(now) {
    const { time, clock, hour, season } = now;
    if (hour.night > 0.6) {
      return;
    }
    const day = Math.floor(time / DAY_SECONDS);
    const { x, foot } = BUFFALO[Math.floor(getRandom(day, 31) * BUFFALO.length)];
    const swim = 0.2 * (1 - step(season.dry, 0.2, 0.6));
    if (clock > 11 && clock < 14.5) {
      floor.draw("buffaloLies", { x, foot, swim: swim * 1.5 }, now);
      drawRings({ x, foot, wide: 24 }, now);
      return;
    }
    const at = time / 44;
    const slice = Math.floor(at);
    const seconds = (at - slice) * 44;
    const getAcross = (n) => 52 * (getRandom(n, 32) - 0.5);
    const [from, to] = [getAcross(slice), getAcross(slice + 1)];
    const walk = Math.abs(to - from) / 13;
    const isWalking = seconds < walk;
    const across = from + (to - from) * (walk > 0 ? clamp(seconds / walk) : 1);
    const looks = getRandom(Math.floor(time / 8), 33) > 0.72;
    const steps = Math.floor(time * 1.5) % 2 === 0 ? "buffalo1" : "buffalo2";
    const piece = isWalking ? steps : looks ? "buffalo" : "buffaloGrazes";
    // The field lies level: the rows of the picture run up to the right.
    const place = { x: x + across, foot: foot - 0.12 * across, side: to > from ? 1 : -1 };
    floor.draw(piece, { ...place, swim }, now);
    if (isWalking) {
      drawRings({ ...place, wide: 20 }, now);
    }
  }

  // Rings run out over the water from who stands or swims in it.
  function drawRings({ x, foot, wide }, { time, season }) {
    if (season.dry > 0.3) {
      return;
    }
    for (let i = 0; i < 3; i++) {
      const share = (time * 0.45 + i / 3) % 1;
      const reach = wide * (0.5 + 0.7 * share);
      const down = 0.6 + 3 * share;
      const look = {
        width: 0.5,
        color: WAKE,
        far: floor.getFar(foot + 1),
        alpha: 0.5 * (1 - share),
      };
      stage.addLine(
        { x: x - reach, y: foot + down * 0.3 },
        { x: x - reach * 0.3, y: foot + down },
        look,
      );
      stage.addLine(
        { x: x - reach * 0.3, y: foot + down },
        { x: x + reach * 0.4, y: foot + down },
        look,
      );
      stage.addLine(
        { x: x + reach * 0.4, y: foot + down },
        { x: x + reach, y: foot + down * 0.3 },
        look,
      );
    }
  }

  // They look for food between the seedlings: swimming in the flooded field, on foot in the dry one.
  function drawDucks(now) {
    const { time, hour, season } = now;
    if (hour.night > 0.5) {
      return;
    }
    const isDry = season.dry > 0.4;
    const place = (i, when) => ({
      x:
        DUCKS.x +
        DUCKS.wide * (1.7 * getNoise(when / 47, 41) - 0.85) +
        17 * (getNoise(when / 13, 50 + i) * 2 - 1) +
        7 * (i - 3),
      foot:
        DUCKS.foot +
        DUCKS.high * (1.2 * getNoise(when / 39, 42) - 0.6) +
        6 * (getNoise(when / 17, 60 + i) * 2 - 1) +
        2.6 * ((i % 3) - 1),
    });
    for (let i = 0; i < DUCKS.count; i++) {
      const own = place(i, time);
      const next = place(i, time + 0.5);
      const isFast = Math.abs(next.x - own.x) > 0.55;
      const pecks = !isFast && getRandom(Math.floor(time / 2.3 + i * 0.4), i) > 0.45;
      const feet = Math.floor(time * 5 + i) % 2 === 0 ? "duck1" : "duck2";
      const piece = pecks ? "duckPecks" : isDry ? feet : "duckSwims";
      const side = next.x > own.x ? 1 : -1;
      const bob = isDry ? 0 : 0.25 * Math.sin(time * 2 + i * 1.7);
      floor.draw(piece, { ...own, side, up: bob, swim: !isDry && pecks ? 0.24 : 0 }, now);
      if (!isDry) {
        const wake = {
          width: 0.5,
          color: WAKE,
          far: floor.getFar(own.foot + 0.6),
          alpha: isFast ? 0.6 : 0.3,
        };
        const back = own.x - side * 3;
        stage.addLine(
          { x: own.x + side * 3.4, y: own.foot + 0.3 },
          { x: back - side * 7, y: own.foot + 2 },
          wake,
        );
        stage.addLine({ x: back, y: own.foot }, { x: back - side * 6, y: own.foot - 1.2 }, wake);
      }
    }
  }

  // Each egret stands in a field, catches something, and flies on to another one.
  function drawEgrets(now) {
    const { time, hour, weather, season } = now;
    if (hour.night > 0.6 || weather.isStormy) {
      return;
    }
    for (let i = 0; i < EGRET.count; i++) {
      const at = time / EGRET.round + i / EGRET.count;
      const number = Math.floor(at);
      const seconds = (at - number) * EGRET.round;
      // Each one has its own places, so 2 never stand on the same spot.
      const getPlace = (n) => EGRETS[(i + EGRET.count * (n % 2)) % EGRETS.length];
      const [from, to] = [getPlace(number), getPlace(number + 1)];
      const flight = Math.hypot(to.x - from.x, to.foot - from.foot) / EGRET.speed;
      const left = EGRET.round - seconds;
      if (left > flight) {
        const catches = getRandom(Math.floor(time / 3.1 + i * 0.3), 71 + i) > 0.68;
        const side = getRandom(Math.floor(time / 13), 74 + i) > 0.5 ? 1 : -1;
        const swim = season.dry > 0.4 ? 0 : 0.14;
        floor.draw(catches ? "egretCatches" : "egret", { ...from, side, swim }, now);
        continue;
      }
      const share = 1 - left / flight;
      const foot = from.foot + (to.foot - from.foot) * share;
      const beat = Math.floor(time * 5 + i) % 2 === 0;
      const isGliding = share > 0.3 && Math.sin(time * 1.7 + i) > 0.55;
      floor.draw(
        beat && !isGliding ? "egretUp" : "egretDown",
        {
          x: from.x + (to.x - from.x) * share,
          foot,
          side: to.x > from.x ? 1 : -1,
          up: 34 * Math.sin(share * Math.PI) + 3,
        },
        now,
      );
    }
  }

  function drawScarecrow(now) {
    // After the harvest there is nothing to watch over.
    if (now.season.dry > 0.6) {
      return;
    }
    const { x, foot } = SCARECROW;
    const push = now.getWind(x);
    const { units } = stage.pieces.scarecrow;
    const size = floor.getSize(foot);
    floor.draw("scarecrow", { x, foot, wade: 0.12 }, now);
    // A ribbon on its arm flies in the wind.
    const from = { x: x + 0.24 * units * size, y: foot - 0.72 * units * size };
    const swing = 1.4 * Math.sin(now.time * (3 + 3 * push));
    stage.addLine(
      from,
      { x: from.x + 3 + 5 * push, y: from.y + 4 - 3.4 * push + swing * 0.5 },
      { width: 0.7, color: [0.92, 0.3, 0.2], far: floor.getFar(foot) - 0.004 },
    );
  }

  // Up and down from flower to flower. It rests with its wings closed.
  function drawButterflies({ time, hour, weather }) {
    if (hour.night > 0.1 || weather.rain > 0.1 || weather.isStormy) {
      return;
    }
    for (let i = 0; i < 2; i++) {
      const at = time / 21 + i * 0.5;
      const number = Math.floor(at);
      const share = clamp((at - number) * 2.4);
      const pick = (n) => FLOWERS[Math.floor(getRandom(n, 81 + i) * FLOWERS.length)];
      const [from, to] = [pick(number), pick(number + 1)];
      const isFlying = share < 1 && from !== to;
      const open = 4 * share * (1 - share);
      const flutter = isFlying
        ? 3 * Math.sin(time * 6 + i) + 22 * open * (getNoise(time, i) - 0.3)
        : 0;
      const beat = Math.floor(time * (isFlying ? 9 : 0.8) + i) % 2 === 0;
      stage.add({
        piece: beat ? "butterflyOpen" : "butterflyClosed",
        x:
          from.x +
          (to.x - from.x) * share +
          (isFlying ? 9 * Math.sin(time * 1.3 + i * 2) * open : 0),
        foot: from.y + (to.y - from.y) * share - flutter,
        far: getDepth(0.9),
        size: 1.15,
        side: to.x > from.x ? 1 : -1,
      });
    }
  }

  // Mist rises from the forest: thick in the morning and in the rain, thin at noon.
  function getMist({ clock, weather, season, hour, getWind }) {
    const morning = step(clock, 4, 6) * (1 - step(clock, 9, 12.5));
    const calm = clamp(1.25 - 0.5 * getWind(320));
    const amount = 0.3 + 0.55 * morning + 0.5 * weather.rain + 0.25 * hour.night;
    return Math.min(1, amount * calm) * (1 - 0.7 * season.dry);
  }

  // The fire of the kitchen, in the morning and in the evening.
  function drawSmoke({ time, clock, getWind }) {
    if (![6, 11.5, 18].some((hour) => Math.abs(clock - hour) < 0.8)) {
      return;
    }
    const wind = getWind(CHIMNEY.x);
    for (let i = 0; i < 8; i++) {
      const share = (time / 8 + i / 8) % 1;
      stage.add({
        piece: "cloudTiny",
        x: CHIMNEY.x + (5 + 34 * wind) * share + 2 * Math.sin(time * 0.6 + i * 2 + share * 4),
        foot: CHIMNEY.y + 2 - 34 * share,
        far: getDepth(2.0),
        mode: MODE.cloud,
        size: 0.06 + 0.24 * share,
        alpha: 0.5 * Math.min(1, share * 6) * (1 - share),
      });
    }
  }

  // Water runs off the big leaves in front, drop by drop, also some time after the rain.
  function drawDrops({ time, weather }) {
    if (weather.rain < 0.05) {
      return;
    }
    LEAF_TIPS.forEach(({ x, y }, i) => {
      for (let part = 0; part < 2; part++) {
        const long = 0.7 + 0.5 * getRandom(i, 95 + part);
        const share = (time / long + getRandom(i, 97 + part)) % 1;
        const fall = 46 * share * share;
        stage.addLine(
          { x: x + part * 2.2, y: y + fall },
          { x: x + part * 2.2, y: y + fall + 1.4 + 3 * share },
          { width: 0.7, color: DROP, far: getDepth(0.7), alpha: 0.75 * weather.rain * (1 - share) },
        );
      }
    });
  }

  function drawFireflies({ time, hour, weather, season }) {
    const amount = hour.night * (1 - 0.7 * season.dry) * (weather.rain > 0.2 ? 0 : 1);
    if (amount < 0.3) {
      return;
    }
    for (let i = 0; i < 26; i++) {
      const blink = Math.sin(time * (0.8 + 0.6 * getRandom(i, 101)) + i * 2.3);
      if (blink < 0.2) {
        continue;
      }
      const foot = 200 + 130 * getRandom(i, 102);
      stage.addGlow({
        x: 150 + 470 * getRandom(i, 103) + 8 * Math.sin(time / 4 + i),
        y: foot - 5 - 9 * getNoise(time / 5, i),
        radius: 2.6 + foot * 0.008,
        color: FIREFLY,
        far: floor.getFar(foot + 8),
        alpha: 0.8 * amount * (blink - 0.2),
        star: 2,
      });
    }
  }

  function drawHutLight({ hour }) {
    if (hour.lamp > 0) {
      const light = { color: WARM, far: getDepth(1.95), alpha: 0.75 * hour.lamp };
      stage.addGlow({ x: 473, y: 155, radius: 15, ...light, star: 0.8 });
    }
  }

  function draw(now) {
    const { time, weather, season, cloudTravel, getWind } = now;
    drawClouds(stage, CLOUDS, now);
    drawSmoke(now);
    drawScarecrow(now);
    drawBuffalo(now);
    drawDucks(now);
    drawEgrets(now);
    drawPeople(now);
    drawPlanting(now);
    drawFarmer(now);
    drawWays(now);
    drawButterflies(now);
    drawDrops(now);
    drawFireflies(now);
    drawHutLight(now);
    // Water runs from one step to the next, all through the wet season.
    const run = getNoise(time * 2.3, 6);
    const water = 1 - 0.85 * step(season.dry, 0.2, 0.7);
    return {
      values: {
        uMirror: MIRROR,
        uPuffs: [Math.max(0.35, weather.clouds), cloudTravel * 0.5],
        uGrassWaves: 0.26,
        uWisps: [getMist(now), 3.6],
        // Before the harvest the rice gets ripe: gold.
        uDry: season.isDrying ? step(season.dry, 0, 0.35) : 0,
      },
      sounds: {
        water: {
          volume: (0.035 + 0.03 * run) * water,
          hertz: 900 + 500 * run,
          deep: 0.03 * water,
        },
        leaves: 0.8 + 0.2 * getWind(320),
      },
    };
  }

  return { draw };
}
