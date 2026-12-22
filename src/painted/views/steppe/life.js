// What lives on the steppe: clouds that march over the huge sky, a shepherd with his flock and his dog, wild horses, a
// rider, a woman who gets water at the fountain, a girl with a kite, a train, a minibus, tractors and a harvester far away,
// storks on a pole, a magpie, ground squirrels, a lark, a buzzard and a fox in the snow. Mongolia and Kazakhstan have a
// round tent, and America has no flock. It follows from the clock and the time of the year alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawButterflies } from "../../whole/butterflies.js";
import { isIn } from "../../whole/calendar.js";
import { drawCircling } from "../../whole/circling.js";
import { drawClouds } from "../../whole/clouds.js";
import { drawTrail } from "../../whole/dust.js";
import { getDepth } from "../../whole/floor.js";
import { getJourney } from "../../whole/journey.js";
import { MODE } from "../../whole/kinds.js";
import { drawKite } from "../../whole/kite.js";
import { drawPercher } from "../../whole/percher.js";
import { drawShower } from "../../whole/shower.js";
import { drawSmoke } from "../../whole/smoke.js";
import { makeStanding } from "../../whole/standing.js";
import { makeStrolls } from "../../whole/strolls.js";
import { drawSwallows } from "../../whole/swallows.js";
import { makeWalkers } from "../../whole/walkers.js";
import { drawTrain } from "./train.js";
import {
  BACK_ROAD,
  BURROWS,
  CHIMNEYS,
  EYE,
  FIELD,
  FLOCK_WAY,
  FLOWERS,
  FOX_WAY,
  HORIZON,
  HORSE_WAY,
  KITE_WAY,
  MEADOW_AT,
  NEST,
  PASTURE_AT,
  PERCHES,
  RIDER_STOP_AT,
  RIDER_WAY,
  STORK_PERCHES,
  STROLL_WAY,
  TROUGH_AT,
  WATER_WAY,
  WINDOWS,
} from "./places.js";

const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.76, 0.42];

// The higher a cloud stands, the nearer it is: big ones over us, small ones over the horizon.
const CLOUDS = [
  { piece: "cloudTower", x: 420, y: 122, size: 1.5, speed: 0.8, from: 0 },
  { piece: "cloudSoft", x: 700, y: 176, size: 1.1, speed: 0.5, from: 0 },
  { piece: "cloudTiny", x: 560, y: 214, size: 0.8, speed: 0.3, from: 0 },
  { piece: "cloudLow", x: 905, y: 205, size: 0.8, speed: 0.33, from: 0 },
  { piece: "cloudTiny", x: 300, y: 226, size: 0.6, speed: 0.24, from: 0 },
  { piece: "cloudRagged", x: 1010, y: 92, size: 1.35, speed: 0.9, from: 0.1 },
  { piece: "streakLong", x: 180, y: 40, size: 1.1, speed: 1, from: 0.1 },
  { piece: "cloudSoft", x: 40, y: 222, size: 0.6, speed: 0.25, from: 0.1 },
  { piece: "cloudTower", x: 830, y: 214, size: 0.7, speed: 0.36, from: 0.2 },
  { piece: "streakMiddle", x: 660, y: 24, size: 1.3, speed: 1.1, from: 0.25 },
  { piece: "cloudTower", x: 90, y: 150, size: 1.7, speed: 0.75, from: 0.4 },
  { piece: "cloudLow", x: 600, y: 120, size: 1.8, speed: 0.85, from: 0.45 },
  { piece: "cloudRagged", x: 330, y: 200, size: 1, speed: 0.45, from: 0.5 },
];

// When each of them is there, in months (see calendar.js).
const STORKS = [2.8, 8];
const YOUNG_STORKS = [4.4, 7.2];
const SWALLOWS = [3, 8.8];
const GROUND_SQUIRRELS = [2.8, 9.4];
const LARKS = [2.3, 6.4];
const KITES = [2.6, 9.6];
const HARVEST = [6, 7.6];
const PLOUGH = [
  [2.8, 3.9],
  [8.6, 10.8],
];
const SHOWERS = [3, 6.2];
const TENT_SUMMER = [4.5, 9.2];

// Who is at home in which steppe. storks: white storks nest there. tent: "always", "summer" or null. grazesInSnow: the
// flock goes out in winter too, as in Mongolia. In the other lands it stays in its shed, and the fox comes.
const LANDS = {
  anatolia: { hasFlock: true, hasStorks: true, tent: null },
  europe: { hasFlock: true, hasStorks: true, tent: null },
  kazakhstan: { hasFlock: true, hasStorks: false, tent: "summer" },
  mongolia: { hasFlock: true, hasStorks: false, tent: "always", grazesInSnow: true },
  america: { hasFlock: false, hasStorks: false, tent: null },
};

export function getLand({ latitude, longitude }) {
  if (longitude < -30) {
    return "america";
  }
  if (longitude > 87) {
    return "mongolia";
  }
  if (longitude > 50 && latitude > 40) {
    return "kazakhstan";
  }
  return latitude > 43 ? "europe" : "anatolia";
}

// From this much snow on, the ground counts as white.
const SNOW_COVER = 0.3;

const FLOCK = { round: 1500, speed: 0.8, meadow: 700, trough: 150 };
// How many meters each sheep goes behind the first one, and how many units nearer or farther.
const SHEEP = [
  { gap: 0, nearer: 0 },
  { gap: 0.9, nearer: -4 },
  { gap: 1.5, nearer: 4 },
  { gap: 2.5, nearer: -1 },
  { gap: 3.1, nearer: 5 },
  { gap: 3.9, nearer: -5 },
  { gap: 4.6, nearer: 2 },
  { gap: 5.6, nearer: -3 },
  { gap: 6.1, nearer: 4 },
];
const SHEPHERD_GAP = 7.8;
const DOG = { gap: 9.4, nearer: 5 };
const LAST_GAP = 11;

const HORSES = { round: 1300, speed: 8.5, wait: 620, gallop: 2.6 };
const HERD = [
  { gap: 0, nearer: 0, isFoal: false },
  { gap: 3.4, nearer: 3, isFoal: false },
  { gap: 5.2, nearer: 5, isFoal: true },
  { gap: 7.6, nearer: -1, isFoal: false },
  { gap: 11, nearer: 2, isFoal: false },
];

const KITE = { hours: [15.4, 18.2], speed: 1.3, hand: { x: 11, y: 45 } };
const TENT = { x: 412, foot: 277, pipe: { x: 28, y: 137 } };
const MAGPIE = {
  perches: PERCHES,
  pieces: ["magpie", "magpieUp", "magpieDown"],
  round: 74,
  speed: 70,
};
const STORK = {
  perches: STORK_PERCHES,
  pieces: ["stork", "storkFlies", "storkFlies"],
  round: 130,
  speed: 60,
  sag: -14,
};

export function makeLife({ stage, art, screen }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });
  const parties = ["olderCouple", "family", "dogMan", "woman"];
  const strolls = makeStrolls([{ ...STROLL_WAY, parties, share: 0.7 }]);
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // Somebody on a way over the floor. pieces: the pictures of the walk. steps: how many meters each one lasts.
  function drawOnWay(way, meters, { pieces, steps, isBack = false, nearer = 0, up = 0 }, now) {
    const { x, foot, side } = way.at(meters);
    const piece = pieces[Math.floor(meters / steps) % pieces.length];
    const place = { x, foot: foot + nearer, side: isBack ? -side : side, wade: 0.05, up };
    floor.draw(piece, place, now);
  }

  // They come from the left, graze on the meadow, drink at the trough and go on.
  function drawFlock(now, { grazesInSnow = false }) {
    const { time, clock, hour, weather, season } = now;
    const slot = Math.floor(time / FLOCK.round);
    const isTime = clock > 6 && clock < 20 && hour.night < 0.3;
    const isBad = weather.isStormy || weather.rain > 0.6 || weather.snow > 0.4;
    const isInShed = season.snow > SNOW_COVER && !grazesInSnow;
    if (!isTime || isBad || isInShed || getRandom(slot, 11) > 0.8) {
      return;
    }
    const seconds = time - (slot + 0.1 * getRandom(slot, 12)) * FLOCK.round;
    const stops = [
      { at: MEADOW_AT, wait: FLOCK.meadow },
      { at: TROUGH_AT, wait: FLOCK.trough },
    ];
    const lead = getJourney(
      { length: FLOCK_WAY.length + LAST_GAP, speed: FLOCK.speed, stops },
      seconds,
    );
    if (lead === null) {
      return;
    }
    const isHalting = lead.stop !== -1;
    const isNoon = season.isWarm && clock > 12 && clock < 15.5 && lead.stop === 0;
    const getMeters = (gap) => {
      const meters = lead.meters - gap;
      return meters < 0 || meters > FLOCK_WAY.length ? null : meters;
    };
    SHEEP.forEach(({ gap, nearer }, i) => {
      const meters = getMeters(gap);
      if (meters === null) {
        return;
      }
      if (!isHalting) {
        drawOnWay(FLOCK_WAY, meters, { pieces: ["sheep1", "sheep2"], steps: 0.32, nearer }, now);
        return;
      }
      const looks = getRandom(Math.floor(time / 9 + i * 0.4), i + 13) > 0.72;
      const rests = isNoon && i % 3 !== 0;
      const piece = rests ? "sheepLies" : looks ? "sheep2" : "sheepGrazes";
      const { x, foot, side } = FLOCK_WAY.at(meters);
      const turns = lead.stop === 0 && getRandom(Math.floor(time / 170), i + 23) > 0.6;
      const place = { x, foot: foot + nearer, side: turns ? -side : side, wade: 0.08 };
      floor.draw(piece, place, now);
    });
    const shepherd = getMeters(SHEPHERD_GAP);
    if (shepherd !== null) {
      const pieces = isHalting ? ["shepherdLeans"] : ["shepherd1", "shepherd2"];
      drawOnWay(FLOCK_WAY, shepherd, { pieces, steps: 0.7 }, now);
    }
    const dog = getMeters(DOG.gap);
    if (dog !== null) {
      const pieces = isHalting ? ["dogLies"] : ["dog1", "dog2"];
      drawOnWay(FLOCK_WAY, dog, { pieces, steps: 0.4, nearer: DOG.nearer }, now);
    }
  }

  // Wild horses gallop in, graze for a while, and are gone again, also in the snow.
  function drawHorses(now) {
    const { time, hour, weather, season } = now;
    const slot = Math.floor(time / HORSES.round);
    if (weather.isStormy || getRandom(slot, 31) > 0.7) {
      return;
    }
    const seconds = time - (slot + 0.3 * getRandom(slot, 32)) * HORSES.round;
    const last = HERD.at(-1).gap;
    const stops = [{ at: PASTURE_AT, wait: HORSES.wait }];
    const length = HORSE_WAY.length + last;
    const lead = getJourney({ length, speed: HORSES.speed, stops }, seconds);
    if (lead === null) {
      return;
    }
    HERD.forEach(({ gap, nearer, isFoal }, i) => {
      const meters = lead.meters - gap;
      if (meters < 0 || meters > HORSE_WAY.length) {
        return;
      }
      const { x, foot, side } = HORSE_WAY.at(meters);
      const row = foot + nearer;
      if (lead.stop === -1) {
        const turn = Math.floor(meters / HORSES.gallop + i * 0.5) % 2;
        const pieces = isFoal ? ["foalRuns", "foal"] : ["horseRuns", "horseGathers"];
        const up = 1.2 * Math.abs(Math.sin((meters / HORSES.gallop) * Math.PI));
        const trail = { x: x - side * 8, foot: row, side, amount: 0.7, seconds: seconds + i };
        const isWhite = season.snow > 0.3;
        const dry = isWhite ? 1 : season.dry * (1 - Math.min(1, 2 * weather.rain));
        drawTrail(stage, floor, { ...trail, dry, brown: isWhite ? 0 : 1 }, now);
        floor.draw(pieces[turn], { x, foot: row, side, up }, now);
        return;
      }
      const looks = hour.night > 0.5 || getRandom(Math.floor(time / 13 + i * 0.4), i + 33) > 0.65;
      const stands = isFoal ? "foal" : "horse";
      const turned = getRandom(Math.floor(time / 210), i + 43) > 0.5 ? -1 : 1;
      const piece = looks || isFoal ? stands : "horseGrazes";
      floor.draw(piece, { x, foot: row, side: turned, wade: 0.05 }, now);
    });
  }

  // She trots by, and on some days her horse gets a rest at the fountain.
  function drawRider({ seconds, seed }, now) {
    const isBack = getRandom(seed, 51) > 0.5;
    const { length } = RIDER_WAY;
    const stop = isBack ? length - RIDER_STOP_AT : RIDER_STOP_AT;
    const stops = getRandom(seed, 52) > 0.4 ? [{ at: stop, wait: 14 }] : [];
    const at = getJourney({ length, speed: 3.1, stops }, seconds);
    if (at === null) {
      return;
    }
    const meters = isBack ? length - at.meters : at.meters;
    const pieces = at.stop === -1 ? ["rider1", "rider2"] : ["riderStands"];
    drawOnWay(RIDER_WAY, meters, { pieces, steps: 1.1, isBack }, now);
  }

  // She fills her can at the spout and carries it home.
  function drawWaterWoman({ seconds }, now) {
    const { length } = WATER_WAY;
    const stops = [{ at: length, wait: 20 }];
    const at = getJourney({ length: 2 * length, speed: 1.15, stops }, seconds);
    if (at === null) {
      return;
    }
    if (at.stop === 0 && at.waited > 2) {
      const { x, foot } = WATER_WAY.at(length);
      floor.draw("womanFills", { x, foot, side: 1, wade: 0.03 }, now);
      return;
    }
    const isBack = at.meters > length;
    const meters = isBack ? 2 * length - at.meters : at.meters;
    drawOnWay(WATER_WAY, meters, { pieces: ["woman1", "woman2"], steps: 0.62, isBack }, now);
  }

  // A girl of the village comes with her kite in the afternoon, when there is wind enough.
  function drawGirl(now) {
    const { time, clock, weather, yearMonth, season } = now;
    const [from, to] = KITE.hours;
    const day = Math.floor(time / DAY_SECONDS);
    const isBad = weather.rain > 0.1 || weather.isStormy || weather.fog > 0.4 || season.snow > 0.2;
    const isOut = clock > from && clock < to && isIn(KITES, yearMonth);
    if (!isOut || isBad || getRandom(day, 61) > 0.7) {
      return;
    }
    const isBack = to - clock < clock - from;
    const seconds = Math.min(clock - from, to - clock) * 3600;
    const meters = Math.min(KITE_WAY.length, seconds * KITE.speed);
    const place = KITE_WAY.at(meters);
    const size = floor.getSize(place.foot);
    if (meters < KITE_WAY.length) {
      const side = isBack ? -place.side : place.side;
      const actor = { ...place, name: "steppeGirl", pose: "walk", meters, side };
      walkers.draw(actor, { shadow: 0.3 * now.hour.shadow, lean: (place.x - now.sun.x) * 0.04 });
      const kite = { piece: "kite", x: place.x - 8 * side, foot: place.foot - 4 };
      stage.add({ ...kite, far: place.far - 0.004, size: 0.5 * size, turn: 0.5 });
      return;
    }
    floor.draw("girl", { x: place.x, foot: place.foot, wade: 0.04 }, now);
    const hand = { x: place.x + KITE.hand.x * size, y: place.foot - KITE.hand.y * size };
    const up = step(seconds - KITE_WAY.length / KITE.speed, 1, 16);
    const look = { size: 0.62, pieces: ["kite"], cross: 34 };
    drawKite(stage, { hand, far: place.far - 0.01, up, ...look }, now);
  }

  // Machines on the far fields: the harvester in July, and a tractor that ploughs before the seed.
  function drawFieldWork(now) {
    const { time, clock, weather, yearMonth, season } = now;
    const isPloughing = PLOUGH.some((span) => isIn(span, yearMonth));
    const piece = isIn(HARVEST, yearMonth) ? "harvester" : isPloughing ? "tractor" : null;
    const isBad = weather.rain > 0.2 || season.snow > 0.1 || weather.isStormy;
    if (piece === null || clock < 7 || clock > 20.5 || isBad) {
      return;
    }
    const { from, to, foot } = FIELD;
    const wide = to - from;
    // At the end of the field it turns, there and back again.
    const way = (time * 1.9 * floor.getMeter(foot)) % (2 * wide);
    const isBack = way > wide;
    const x = isBack ? to - (way - wide) : from + way;
    const side = isBack ? -1 : 1;
    drawTrail(stage, floor, { x, foot, side, amount: 1.4, dry: 1, seconds: time % 1000 }, now);
    floor.draw(piece, { x, foot, side }, now);
  }

  function drawMinibus({ seconds, seed }, now) {
    const { foot, left, right } = BACK_ROAD;
    const side = getRandom(seed, 71) > 0.5 ? 1 : -1;
    const way = seconds * 13 * floor.getMeter(foot);
    if (way > right - left) {
      return;
    }
    const x = side > 0 ? left + way : right - way;
    const { snow, dry } = now.season;
    const trail = { amount: 1.3, dry: snow > 0.3 ? 0.8 : dry, brown: snow > 0.3 ? 0 : 1 };
    drawTrail(stage, floor, { x: x - side * 9, foot, side, seconds, ...trail }, now);
    floor.draw("minibus", { x, foot, side }, now);
    if (now.hour.lamp > 0) {
      const light = { color: WARM, far: floor.getFar(foot) - 0.004, alpha: 0.9 * now.hour.lamp };
      stage.addGlow({ x: x + side * 11, y: foot - 4, radius: 6, ...light, star: 2 });
    }
  }

  function drawTent(now) {
    const { hour } = now;
    const { x, foot, pipe } = TENT;
    floor.draw("tent", { x, foot }, now);
    const size = floor.getSize(foot);
    const far = floor.getFar(foot) - 0.004;
    const top = { x: x + pipe.x * size, y: foot - pipe.y * size };
    const look = { high: 30, drift: [4, 30], size: [0.05, 0.2] };
    if (!now.weather.isStormy) {
      drawSmoke(stage, { ...top, far, ...look }, now);
    }
    if (hour.lamp > 0) {
      const light = { color: WARM, far, alpha: 0.7 * hour.lamp };
      stage.addGlow({ x, y: foot - 9, radius: 14, ...light, star: 1.2 });
    }
  }

  // The nest is there all year. In summer the heads of the young look out of it.
  function drawStorks(now) {
    const { hour, yearMonth } = now;
    const size = floor.getSize(NEST.foot);
    const piece = isIn(YOUNG_STORKS, yearMonth) ? "nestYoung" : "nest";
    const far = floor.getFar(NEST.foot) - 0.006;
    stage.add({ piece, x: NEST.x, foot: NEST.y + 1, far, size, snow: now.season.snow });
    if (isIn(STORKS, yearMonth)) {
      drawPercher(stage, hour.night > 0.5 ? { ...STORK, perches: [STORK_PERCHES[0]] } : STORK, now);
    }
  }

  // They look out of their burrow like little poles, and run to the next one.
  function drawGroundSquirrels(now) {
    const { time, hour, weather, yearMonth } = now;
    const isBad = weather.rain > 0.2 || weather.isStormy;
    if (!isIn(GROUND_SQUIRRELS, yearMonth) || hour.night > 0.1 || isBad) {
      return;
    }
    const round = 34;
    BURROWS.forEach((burrow, i) => {
      const turn = time / round + i * 0.37;
      const slot = Math.floor(turn);
      const seconds = (turn - slot) * round;
      if (getRandom(slot, 81 + i) > 0.62) {
        return;
      }
      const next = BURROWS[(i + 1) % BURROWS.length];
      const run = clamp((seconds - 26) / 2.2);
      const x = burrow.x + (next.x - burrow.x) * run;
      const foot = burrow.foot + (next.foot - burrow.foot) * run;
      const side = next.x > burrow.x ? 1 : -1;
      if (run > 0 && run < 1) {
        const up = 0.7 * Math.abs(Math.sin(seconds * 14));
        floor.draw("squirrelRuns", { x, foot, side, up }, now);
        return;
      }
      // It comes up out of the ground, and sinks into it again.
      const out = run === 0 ? clamp(seconds / 0.5) : clamp((round - 1 - seconds) / 0.4);
      if (out > 0) {
        const look = getRandom(Math.floor(time / 5), 84 + i) > 0.5 ? 1 : -1;
        const far = floor.getFar(foot);
        const size = floor.getSize(foot);
        stage.add({ piece: "squirrel", x, foot, far, size, side: look, stretch: out });
      }
    });
  }

  // It climbs into the sky and sings there on one spot, then it falls down like a stone.
  function drawLark({ time, hour, weather, yearMonth }) {
    if (!isIn(LARKS, yearMonth) || hour.night > 0.2 || weather.rain > 0.1 || weather.isStormy) {
      return;
    }
    const slot = Math.floor(time / 95);
    const seconds = time - slot * 95;
    if (getRandom(slot, 91) > 0.75) {
      return;
    }
    const home = { x: 90 + 200 * getRandom(slot, 92), foot: 290 };
    const high = step(seconds, 12, 40) * (1 - clamp((seconds - 84) / 3.2) ** 2);
    const size = floor.getSize(home.foot);
    if (high <= 0) {
      const looks = { piece: "lark", x: home.x, foot: home.foot, far: floor.getFar(home.foot) };
      stage.add({ ...looks, size, side: seconds % 9 > 4 ? 1 : -1 });
      return;
    }
    stage.add({
      piece: "larkFlies",
      x: home.x + 6 * high * Math.sin(time * 0.7),
      foot: home.foot - 170 * high + 1.5 * Math.sin(time * 11),
      far: floor.getFar(home.foot),
      size,
    });
  }

  // In the snow it listens for mice, jumps high and comes down with its nose first.
  function drawFox({ seconds, seed }, now) {
    const { length } = FOX_WAY;
    const stops = [0.24, 0.5, 0.74].map((share) => ({ at: length * share, wait: 6 }));
    const isBack = getRandom(seed, 101) > 0.5;
    const at = getJourney({ length, speed: 1.7, stops }, seconds);
    if (at === null) {
      return;
    }
    const meters = isBack ? length - at.meters : at.meters;
    const jump = clamp((at.waited - 4) / 0.9);
    if (at.stop === -1 || jump === 0 || jump === 1) {
      const up = at.stop === -1 ? 0.8 * Math.abs(Math.sin(meters * 5)) : 0;
      drawOnWay(FOX_WAY, meters, { pieces: ["fox"], steps: 1, isBack, up }, now);
      return;
    }
    const { x, foot, side } = FOX_WAY.at(meters);
    const meter = floor.getMeter(foot);
    const up = 0.75 * meter * 4 * jump * (1 - jump);
    floor.draw("foxJumps", { x, foot, side: isBack ? -side : side, up }, now);
  }

  // The wind blows loose snow over the ground in long low streaks.
  function drawBlowingSnow({ time, weather, season, getWind, hour }) {
    const power = step(season.snow, 0.2, 0.6) * step(weather.wind, 0.7, 1.7);
    if (power === 0) {
      return;
    }
    for (let i = 0; i < 40; i++) {
      const foot = 266 + 84 * getRandom(i, 111) ** 1.6;
      const meter = floor.getMeter(foot);
      const way = 900;
      const speed = (4 + 5 * weather.wind) * meter;
      const x = ((getRandom(i, 112) * way + time * speed) % way) - 130;
      stage.add({
        piece: i % 3 === 0 ? "streakLong" : "streakMiddle",
        x,
        foot: foot + 1.5 * Math.sin(time * 1.7 + i),
        far: floor.getFar(foot),
        mode: MODE.cloud,
        size: 0.05 + 0.017 * meter,
        stretch: 0.7,
        alpha: 0.5 * power * clamp(0.2 + getWind(x)) * (1 - 0.5 * hour.night),
      });
    }
  }

  function drawVillage(now) {
    const { clock, season, hour } = now;
    const cooks = [7, 12, 18.6].some((at) => Math.abs(clock - at) < 1);
    CHIMNEYS.forEach((place, seed) => {
      if (season.isWarm ? cooks && seed % 2 === 0 : true) {
        const look = { high: 13, drift: [2, 14], size: [0.02, 0.08], alpha: 0.6 };
        drawSmoke(stage, { ...place, far: getDepth(40), seed, ...look }, now);
      }
    });
    if (hour.lamp > 0) {
      const light = { color: WARM, far: getDepth(39), alpha: 0.85 * hour.lamp };
      for (const { x, y } of WINDOWS) {
        stage.addGlow({ x, y, radius: 2.4, ...light, star: 2 });
      }
    }
  }

  function drawWalkers(now) {
    const { time, clock, season, hour, sun, weather } = now;
    const isWet = weather.rain > 0.2 || weather.snow > 0.3 || weather.isStormy;
    for (const actor of strolls.getActors({ time, clock, isCold: !season.isWarm, isWet })) {
      walkers.draw(actor, { shadow: 0.3 * hour.shadow, lean: (actor.x - sun.x) * 0.04 });
      if (actor.owner) {
        walkers.drawLeash(actor.owner, actor);
      }
    }
  }

  const isDay = ({ night, isRough }) => night < 0.2 && !isRough;
  const moments = [
    { id: "train", slots: 1, weight: () => 1.5 },
    { id: "minibus", slots: 1, weight: ({ night, isRough }) => (isRough || night > 0.8 ? 0 : 0.8) },
    { id: "rider", slots: 3, weight: (state) => (isDay(state) ? 0.9 : 0) },
    { id: "water", slots: 2, weight: (state) => (state.hasFlock && isDay(state) ? 1.2 : 0) },
    { id: "buzzard", slots: 3, weight: (state) => (isDay(state) && state.isWarm ? 1.1 : 0) },
    { id: "fox", slots: 2, weight: (state) => (state.hasFox && !state.isRough ? 1.6 : 0) },
  ];

  // Gives how loud the train is.
  function drawEvents(now, { hasFlock, grazesInSnow = false }) {
    const { time, hour, weather, season } = now;
    const state = {
      night: hour.night,
      isRough: weather.rain > 0.5 || weather.snow > 0.5 || weather.isStormy,
      isWarm: season.isWarm,
      hasFox: season.snow > SNOW_COVER && !grazesInSnow,
      hasFlock,
    };
    const draws = {
      minibus: (event) => drawMinibus(event, now),
      rider: (event) => drawRider(event, now),
      water: (event) => drawWaterWoman(event, now),
      buzzard: (event) =>
        drawCircling(stage, { piece: "buzzard", x: 250, y: 96, count: 1, size: 0.5, ...event }),
      fox: (event) => drawFox(event, now),
    };
    let rumble = 0;
    for (const event of getMoments(moments, time, state)) {
      if (event.id === "train") {
        rumble = Math.max(rumble, drawTrain(stage, floor, event, now));
      } else {
        draws[event.id](event);
      }
    }
    return rumble;
  }

  // The season as one number for the land (see tools/painted/steppe_painting.py): up to 0.56 the grass turns gold, and from
  // there to 0.98 the tree loses its leaves. In spring both come back together.
  function getTurn({ at, dry, fallen }) {
    const grass = 0.56 * Math.max(dry, step(at, 1.4, 1.95));
    if (fallen > 0) {
      return Math.max(grass, 0.56 + 0.42 * fallen);
    }
    const spring = 1 - step(at, 0.75, 1);
    return grass + (0.98 * dry - grass) * spring;
  }

  function draw(now) {
    const { time, clock, hour, weather, season, yearMonth, getWind } = now;
    const land = getLand(now.place);
    const home = LANDS[land];
    const turn = getTurn(season);
    drawClouds(stage, CLOUDS, now);
    // In the afternoons of spring a shower stands over the far plain.
    const isShowerTime = isIn(SHOWERS, yearMonth) && clock > 12.5 && clock < 20;
    drawShower(stage, { top: 214, foot: 256.4, amount: isShowerTime ? 1 : 0 }, now);
    drawVillage(now);
    drawFieldWork(now);
    drawHorses(now);
    if (home.hasFlock) {
      drawFlock(now, home);
      drawGirl(now);
    } else {
      drawWalkers(now);
    }
    if (home.tent === "always" || (home.tent === "summer" && isIn(TENT_SUMMER, yearMonth))) {
      drawTent(now);
    }
    if (home.hasStorks) {
      drawStorks(now);
    }
    if (hour.night < 0.4) {
      drawPercher(stage, MAGPIE, now);
    }
    drawGroundSquirrels(now);
    drawLark(now);
    if (isIn(SWALLOWS, yearMonth)) {
      drawSwallows(stage, { middle: 214, high: 58 }, now);
    }
    if (season.at > 0.3 && season.at < 1.3 && season.dry < 0.5) {
      const getLook = (y) => ({ far: floor.getFar(y + 4), size: 0.35 + 0.005 * (y - 280) });
      drawButterflies(stage, { flowers: FLOWERS, count: 3, getLook }, now);
    }
    drawBlowingSnow(now);
    const rumble = drawEvents(now, home);
    const isSpring = season.at < 0.75;
    const heat = step(clock, 10, 12.5) * (1 - step(clock, 16.5, 18.5)) * (1 - weather.cover);
    const isHot = season.isWarm ? step(season.dry, 0.4, 0.9) * (1 - weather.rain) : 0;
    const splash = getNoise(time * 2.7, 5);
    return {
      values: {
        uFallen: turn,
        // Poppies and tulips open when the grass is green, and are gone with it.
        uBloom: step(season.dry, 0.75, 0.3) * step(season.at, 0.1, 0.4),
        uBlossom: isSpring ? 0.85 * step(turn, 0.08, 0.4) : 0,
        uGrassWaves: 0.5 * (1 - season.snow),
        uSpout: [508, 303.5],
        uHeat: 0.6 * heat * isHot * hour.beams,
      },
      sounds: {
        // The jet of the fountain, until it freezes, and the deep roll of a train.
        water: {
          volume: season.ice > 0.7 ? 0 : 0.03 + 0.02 * splash,
          hertz: 1100 + 500 * splash,
          deep: 0.4 * rumble,
        },
        leaves: 0.7 + 0.3 * season.dry + 0.2 * getWind(300),
        // Grasshoppers in the dry grass.
        cicadas: 0.35 * heat * isHot * step(getNoise(time / 9, 7), 0.2, 0.4),
      },
    };
  }

  return { draw };
}
