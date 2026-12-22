// What lives on the savanna: people who rest in the shade of the tree, and others who pass on the track, elephants that
// come to drink, giraffes at the acacias, zebras or zebus in the grass, guineafowl, hornbills, vultures, and the dust of the
// dry season. It follows from the clock alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { makeStanding } from "../../whole/standing.js";

const HORIZON = 230;
// We sit on the ground, so our eyes are this many meters over it.
const EYE = 1.35;
const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.76, 0.42];
const FIREFLY = [0.78, 1, 0.42];
const RAIN_COLOR = [0.42, 0.5, 0.6];

const CLOUDS = [
  { piece: "cloudSoft", x: 420, y: 196, size: 0.8, speed: 0.4, from: 0 },
  { piece: "cloudTiny", x: 610, y: 176, size: 0.9, speed: 0.4, from: 0 },
  { piece: "cloudTower", x: 830, y: 212, size: 0.75, speed: 0.45, from: 0 },
  { piece: "streakLong", x: 200, y: 158, size: 0.9, speed: 0.7, from: 0.15 },
  { piece: "cloudRagged", x: 1000, y: 186, size: 0.9, speed: 0.5, from: 0.3 },
  { piece: "streakMiddle", x: 560, y: 130, size: 1.1, speed: 0.8, from: 0.3 },
  { piece: "cloudLow", x: 330, y: 216, size: 0.8, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 620, y: 200, size: 1, speed: 0.6, from: 0.5 },
];

// Who rests under the tree, in 3 parts of the day. Each day it is somebody else, or nobody.
const RESTS = [
  { hours: [8.5, 11.5], share: 0.6 },
  { hours: [12, 15], share: 0.85 },
  { hours: [15.5, 18.4], share: 0.9 },
];
const SEATS = {
  man: { x: 262, foot: 307, poses: ["manSits", "manDrinks"], change: 17, share: 0.3 },
  woman: { x: 332, foot: 311, poses: ["womanSits", "womanReads"], change: 29, share: 0.45 },
  dog: { x: 402, foot: 316, poses: ["dogLies", "dogSleeps"], change: 41, share: 0.5 },
  backpack: { x: 222, foot: 304, poses: ["backpack"], change: 100, share: 0 },
};
const COMPANIES = [
  ["man", "woman", "dog", "backpack"],
  ["man", "dog"],
  ["woman", "backpack"],
  ["man", "woman", "backpack"],
];
const FADE_HOURS = 0.006;

// The track over the plain. Who comes on it is behind the trunk before the left end.
const TRACK = { foot: 268.5, left: 150, right: 672 };
// steps: how many meters a picture of the walk lasts.
const PASSING = {
  bicycle: { speed: 3, steps: 1.3, members: [{ pieces: ["bicycle1", "bicycle2"], gap: 0 }] },
  motorbike: { speed: 7, steps: 9, dust: 1, members: [{ pieces: ["motorbike"], gap: 0 }] },
  pupils: {
    speed: 1.4,
    steps: 0.55,
    members: [
      { pieces: ["pupil1", "pupil2"], gap: 0 },
      { pieces: ["pupil2", "pupil1"], gap: 1.1, up: 0.6 },
      { pieces: ["pupil1", "pupil2"], gap: 2.6, up: -0.7 },
    ],
  },
  herd: {
    speed: 1.05,
    steps: 0.62,
    dust: 0.5,
    members: [
      { pieces: ["zebu1", "zebu2"], gap: 0 },
      { pieces: ["goat1", "goat2"], gap: 1.9, up: -1.4 },
      { pieces: ["zebu2", "zebu1"], gap: 3.1, up: 1.6 },
      { pieces: ["goat2", "goat1"], gap: 4.6, up: -1 },
      { pieces: ["goat1", "goat2"], gap: 5.6, up: 0.8 },
      { pieces: ["zebu1", "zebu2"], gap: 6.9, up: 0 },
      { pieces: ["herder1", "herder2"], gap: 9.2, up: 0 },
    ],
  },
  giraffe: { speed: 1.5, steps: 1.15, members: [{ pieces: ["giraffe1", "giraffe2"], gap: 0 }] },
};
// Between the water hole and the track.
const GIRAFFE_ROW = 260;

// The elephants come from the right, drink at the end of the water hole, and go back.
const HERD = { round: 560, walk: 1.1, drink: [90, 170], steps: 0.8, from: 700 };
const ELEPHANTS = [
  { x: 446, foot: 249.5, gap: 0, isCalf: false },
  { x: 483, foot: 247.6, gap: 3.1, isCalf: false },
  { x: 512, foot: 251.4, gap: 6, isCalf: true },
  { x: 548, foot: 249, gap: 7.6, isCalf: false },
];
// In the dry season they walk over the cracked mud to the last water in its middle.
const MUD = 58;

// Animals that stay around their place in the grass.
const GRAZERS = [
  { x: 556, foot: 243.5 },
  { x: 604, foot: 246 },
  { x: 516, foot: 240 },
  { x: 474, foot: 238.6 },
  { x: 628, foot: 239.5 },
];
const GRAZE_SLICE = 42;
const GRAZE_WALK = 9;
// There are zebras in the east and the south of Africa, not in the west: there zebus graze.
const ZEBRA_LANDS = { eastOf: 26, southOf: 9 };
const ZEBRAS = { looks: "zebra", eats: "zebraGrazes", walks: ["zebra1", "zebra2"] };
const ZEBUS = { looks: "zebu2", eats: "zebuGrazes", walks: ["zebu1", "zebu2"] };

// 2 giraffes at the crowns of the far acacias.
const BROWSERS = [
  { x: 271, foot: 236.4, side: 1 },
  { x: 410, foot: 236.2, side: -1 },
];
const FLOCK = { count: 6, foot: 287, round: 150 };
const PERCHES = [
  { x: 260, y: 122 },
  { x: 431, y: 91 },
  { x: 512, y: 83 },
];
const HORNBILL = { round: 96, speed: 62, size: 0.9, far: getDepth(1.75) };
const VILLAGE = [470, 477, 487, 611];

export function makeLife({ stage }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });

  // Everybody who rests now, with how much of them has come.
  function drawResting(now) {
    const { time, clock, weather } = now;
    if (weather.isStormy || weather.rain > 0.5) {
      return;
    }
    const day = Math.floor(time / DAY_SECONDS);
    RESTS.forEach(({ hours: [from, to], share }, part) => {
      const seed = day * 3 + part;
      const alpha = clamp(Math.min(clock - from, to - clock) / FADE_HOURS);
      if (alpha <= 0 || getRandom(seed, 12) > share) {
        return;
      }
      for (const name of COMPANIES[Math.floor(getRandom(seed, 13) * COMPANIES.length)]) {
        const { x, foot, poses, change, share: other } = SEATS[name];
        const isOther = getRandom(Math.floor(time / change), foot) < other;
        floor.draw(isOther ? poses[1] : poses[0], { x, foot, alpha }, now);
      }
    });
  }

  // Somebody or an animal walks over the plain, and everybody behind it. seconds: since they set out.
  function drawPassing(id, { seconds, seed }, foot, now) {
    const { speed, steps, members, dust = 0 } = PASSING[id];
    const side = getRandom(seed, 5) < 0.5 ? 1 : -1;
    for (const { pieces, gap, up = 0 } of members) {
      const meters = seconds * speed - gap;
      const row = foot - up;
      const way = Math.max(0, meters) * floor.getMeter(foot);
      const x = side > 0 ? TRACK.left + way : TRACK.right - way;
      if (meters <= 0 || x < TRACK.left || x > TRACK.right) {
        continue;
      }
      const piece = pieces[Math.floor(meters / steps) % pieces.length];
      const wade = id === "giraffe" ? 0.05 : 0;
      floor.draw(piece, { x, foot: row, side, wade }, now);
      if (dust * now.season.dry > 0.2) {
        drawDust({ x: x - side * 8, foot: row, side, amount: dust, seconds: meters / speed }, now);
      }
    }
  }

  // Dry earth hangs in the air behind feet and wheels.
  function drawDust({ x, foot, side, amount, seconds }, { season, getWind }) {
    const meter = floor.getMeter(foot);
    for (let i = 0; i < 5; i++) {
      const age = (seconds * 0.9 + i / 5) % 1;
      stage.add({
        piece: i % 2 === 0 ? "cloudSoft" : "cloudRagged",
        x: x - side * (4 + 2.4 * meter * age * amount) + 14 * getWind(x) * age,
        foot: foot + 0.8 - 0.35 * meter * age,
        far: floor.getFar(foot) - 0.004,
        mode: MODE.cloud,
        size: (0.05 + 0.16 * age) * (0.7 + 0.6 * amount),
        alpha: 0.42 * amount * season.dry * (1 - age) * Math.min(1, age * 6),
        snow: 1,
      });
    }
  }

  function drawElephants(now) {
    const { time, season, weather } = now;
    const number = Math.floor(time / HERD.round);
    // They need the water hole most when the land is dry.
    if (weather.isStormy || getRandom(number, 21) > 0.55 + 0.35 * season.dry) {
      return;
    }
    const start = HERD.round * 0.3 * getRandom(number, 22);
    const seconds = time - number * HERD.round - start;
    const stay = HERD.drink[0] + (HERD.drink[1] - HERD.drink[0]) * getRandom(number, 23);
    ELEPHANTS.forEach(({ x: place_, foot, gap, isCalf }, i) => {
      const goal = place_ - MUD * step(season.dry, 0.5, 1);
      const meter = floor.getMeter(foot);
      const way = (HERD.from - goal) / meter;
      const walk = way / HERD.walk;
      const own = seconds - gap;
      const leaves = walk + stay + 2 * i;
      if (own < 0 || own > leaves + walk) {
        return;
      }
      const isThere = own >= walk && own < leaves;
      const isBack = own >= leaves;
      const walked = isBack ? (own - leaves) * HERD.walk : Math.min(way, own * HERD.walk);
      const x = isBack ? goal + walked * meter : HERD.from - walked * meter;
      const place = { x, foot, side: isBack ? 1 : -1, wade: 0.09 };
      const picture = Math.floor(walked / HERD.steps + i * 0.5);
      const drinks = Math.floor(time / 7 + i * 0.6) % 3 > 0;
      if (isCalf) {
        const lifts = isThere && getRandom(Math.floor(time / 6), 24) > 0.6;
        const step_ = isThere ? "calf2" : picture % 2 === 0 ? "calf1" : "calf2";
        floor.draw(lifts ? "calfLifts" : step_, place, now);
        return;
      }
      const walks = ["elephant1", "elephant2", "elephant3", "elephant2"][picture % 4];
      floor.draw(isThere ? (drinks ? "elephantDrinks" : "elephant2") : walks, place, now);
    });
  }

  // They graze, look up, and take some steps.
  function drawGrazers(now) {
    const { time, hour, place } = now;
    const isZebraLand =
      place?.longitude > ZEBRA_LANDS.eastOf && place?.latitude < ZEBRA_LANDS.southOf;
    const { looks, eats, walks } = isZebraLand ? ZEBRAS : ZEBUS;
    // At night the zebus are at home.
    if (!isZebraLand && hour.night > 0.4) {
      return;
    }
    GRAZERS.forEach(({ x, foot }, i) => {
      const at = time / GRAZE_SLICE + getRandom(i, 31);
      const slice = Math.floor(at);
      const seconds = (at - slice) * GRAZE_SLICE;
      const getAcross = (n) => 2.6 * floor.getMeter(foot) * (getRandom(n, i + 60) - 0.5);
      const [from, to] = [getAcross(slice), getAcross(slice + 1)];
      const isWalking = seconds < GRAZE_WALK;
      const across = from + (to - from) * clamp(seconds / GRAZE_WALK);
      const isUp = getRandom(Math.floor(time / 8 + i * 0.4), i + 9) > 0.7;
      const step_ = walks[Math.floor(time * 1.6 + i) % 2];
      const piece = isWalking ? step_ : isUp ? looks : eats;
      const side = to > from ? 1 : -1;
      floor.draw(piece, { x: x + across, foot, side, wade: 0.12 }, now);
    });
  }

  function drawBrowsers(now) {
    const { time, hour, weather } = now;
    if (hour.night > 0.7 || weather.isStormy) {
      return;
    }
    BROWSERS.forEach(({ x, foot, side }, i) => {
      // Now one of them is there, now both, now none.
      const slot = Math.floor(time / 240 + i * 0.37);
      const share = time / 240 + i * 0.37 - slot;
      if (getRandom(slot, 41 + i) > 0.62) {
        return;
      }
      const alpha = clamp(Math.min(share, 1 - share) * 30);
      const bends = getRandom(Math.floor(time / 11 + i * 0.5), 43) > 0.6;
      floor.draw(bends ? "giraffeEats" : "giraffe", { x, foot, side, alpha, wade: 0.05 }, now);
    });
  }

  // The flock runs a bit, stops and pecks, now to one side and now to the other.
  function drawGuineafowl(now) {
    const { time, hour, weather } = now;
    if (hour.night > 0.25 || weather.isStormy) {
      return;
    }
    const slot = Math.floor(time / FLOCK.round);
    if (getRandom(slot, 51) > 0.6) {
      return;
    }
    const seconds = time - slot * FLOCK.round;
    const side = getRandom(slot, 52) < 0.5 ? 1 : -1;
    // How far the flock went after some seconds: it walks in 9 of 14 of them.
    const getWay = (when) => Math.floor(when / 14) * 9 + Math.min(9, when % 14);
    const alpha = clamp(Math.min(seconds, FLOCK.round - seconds) / 1.5);
    for (let i = 0; i < FLOCK.count; i++) {
      const foot = FLOCK.foot + 13 * (getRandom(i, 53) - 0.4);
      const own = seconds + 3 * getRandom(i, 54);
      const isWalking = own % 14 < 9;
      const way = getWay(own) * 0.09 * floor.getMeter(foot);
      const start = side > 0 ? 330 : 625;
      const x = start + side * (way + 26 * (0.7 * getRandom(i, 55) + i * 0.95));
      const pecks = !isWalking || getRandom(Math.floor(own * 1.3), i) > 0.8;
      const hop = isWalking ? 0.5 * Math.abs(Math.sin(own * 9)) : 0;
      floor.draw(
        pecks ? "guineafowlPecks" : "guineafowl",
        { x, foot, side, up: hop, alpha, wade: 0.18 },
        now,
      );
    }
  }

  // It sits on a branch, looks around, and flies to the next one: some beats, then a glide.
  function drawHornbill({ time, hour, weather }) {
    if (hour.night > 0.5) {
      return;
    }
    const slot = Math.floor(time / HORNBILL.round);
    const seconds = time - slot * HORNBILL.round;
    const getPerch = (n) => PERCHES[Math.floor(getRandom(n, 61) * PERCHES.length)];
    const [from, to] = [getPerch(slot), getPerch(slot + 1)];
    const { far, size } = HORNBILL;
    const flight = Math.hypot(to.x - from.x, to.y - from.y) / HORNBILL.speed;
    const share = clamp(1 - (HORNBILL.round - seconds) / Math.max(0.01, flight));
    if (share === 0 || from === to || weather.isStormy) {
      const side = getRandom(Math.floor(time / 7), 62) > 0.5 ? 1 : -1;
      stage.add({ piece: "hornbill", x: from.x, foot: from.y, far, size, side });
      return;
    }
    const beats = Math.sin(time * 3) > -0.35;
    const isUp = beats && Math.floor(time * 9) % 2 === 0;
    stage.add({
      piece: isUp ? "hornbillUp" : "hornbillDown",
      x: from.x + (to.x - from.x) * share,
      foot: from.y + (to.y - from.y) * share + 16 * Math.sin(share * Math.PI) + 6,
      far,
      size,
      side: to.x > from.x ? 1 : -1,
    });
  }

  // They circle in the warm air of the day, high over the plain.
  function drawVultures({ time, clock, hour, weather }) {
    const warm = step(clock, 9, 10.5) * (1 - step(clock, 16.5, 18)) * (1 - hour.lowSun);
    const isBad = weather.rain > 0.2 || weather.fog > 0.3 || weather.isStormy;
    if (warm === 0 || hour.night > 0.1 || isBad) {
      return;
    }
    const middle = { x: 470 + 60 * Math.sin(time / 97), y: 178 + 10 * Math.sin(time / 61) };
    for (let i = 0; i < 3; i++) {
      const turn = time * (0.2 + 0.03 * i) + i * 2.2;
      const side = Math.sin(turn) > 0 ? -1 : 1;
      stage.add({
        piece: Math.abs(Math.cos(turn)) > 0.75 ? "vultureTurns" : "vulture",
        x: middle.x + (44 + 13 * i) * Math.cos(turn),
        foot: middle.y + 13 * Math.sin(turn) - 9 * i,
        far: getDepth(20),
        size: 0.2 + 0.03 * Math.sin(turn),
        side,
        alpha: warm,
      });
    }
  }

  // In the wet season a shower hangs far away over the plain, and moves with the wind.
  function drawShower({ cloudTravel, season, weather, hour }) {
    const amount = clamp(1 - 1.6 * season.dry) * step(weather.clouds, 0.2, 0.5);
    if (amount === 0 || weather.fog > 0.3) {
      return;
    }
    const x = ((((330 + cloudTravel * 0.3) % 760) + 760) % 760) - 60;
    const alpha = amount * (1 - 0.5 * hour.night);
    // Many thin curtains lie over each other, so it has no edge.
    for (let i = 0; i < 40; i++) {
      const at = x + (i - 19.5) * 2;
      const strength = 0.5 + 0.5 * getNoise(cloudTravel * 0.2 + i * 0.3, 71);
      stage.addLine(
        { x: at, y: 198 },
        { x: at - 9, y: 229.5 },
        {
          width: 11,
          color: RAIN_COLOR,
          far: 1,
          alpha: 0.075 * alpha * strength * (1 - Math.abs(i - 19.5) / 21),
        },
      );
    }
    stage.add({
      piece: "cloudLow",
      x: x + 2,
      foot: 206,
      far: 1,
      mode: MODE.cloud,
      size: 0.72,
      alpha,
    });
  }

  // A small whirl of dust walks over the dry plain.
  function drawDustDevil({ seconds, seed }, { getWind }) {
    const foot = 239 + 8 * getRandom(seed, 81);
    const meter = floor.getMeter(foot);
    const x = 300 + 260 * getRandom(seed, 82) + seconds * (2 + 5 * getWind(300));
    const alpha = clamp(Math.min(seconds, 46 - seconds) / 5);
    for (let i = 0; i < 22; i++) {
      const share = i / 21;
      const turn = seconds * 5 + i * 1.3;
      const wide = (0.2 + 1.2 * share * share) * meter;
      stage.add({
        piece: i % 3 === 0 ? "cloudRagged" : "cloudSoft",
        x: x + wide * Math.sin(turn) + 9 * Math.sin(seconds * 0.7 + share * 2.4) * share,
        foot: foot - share * 5.2 * meter,
        far: floor.getFar(foot),
        mode: MODE.cloud,
        size: 0.05 + 0.13 * share + 0.03 * (1 + Math.cos(turn)),
        alpha: 0.34 * alpha * (1 - 0.75 * share),
        snow: 1,
      });
    }
  }

  function drawFireflies({ time, hour, season, weather }) {
    const amount = hour.night * clamp(1 - 2 * season.dry) * (weather.rain > 0.2 ? 0 : 1);
    if (amount < 0.3) {
      return;
    }
    for (let i = 0; i < 16; i++) {
      const blink = Math.sin(time * (0.9 + 0.5 * getRandom(i, 91)) + i * 2.1);
      if (blink < 0.25) {
        continue;
      }
      const foot = 246 + 34 * getRandom(i, 92);
      stage.addGlow({
        x: 250 + 370 * getRandom(i, 93) + 9 * Math.sin(time / 5 + i),
        y: foot - (0.4 + 0.5 * getNoise(time / 6, i)) * floor.getMeter(foot),
        radius: 2 + (foot - 240) * 0.05,
        color: FIREFLY,
        far: floor.getFar(foot),
        alpha: 0.75 * amount * (blink - 0.25),
        star: 2,
      });
    }
  }

  function drawVillage({ hour }) {
    if (hour.lamp > 0) {
      for (const [i, x] of VILLAGE.entries()) {
        const light = { color: WARM, far: getDepth(38), alpha: 0.85 * hour.lamp };
        stage.addGlow({ x, y: 229 - 0.6 * (i % 2), radius: 2.6, ...light, star: 2 });
      }
    }
  }

  const moments = [
    { id: "bicycle", slots: 1, weight: ({ night, isRough }) => (night > 0.3 || isRough ? 0 : 1.6) },
    { id: "motorbike", slots: 1, weight: ({ night, isRough }) => (night > 0.6 || isRough ? 0 : 1) },
    {
      id: "pupils",
      slots: 1,
      weight: ({ clock, isRough }) =>
        !isRough && ((clock > 6.4 && clock < 8) || (clock > 13 && clock < 16)) ? 2 : 0,
    },
    { id: "herd", slots: 1, weight: ({ night, isRough }) => (night > 0.1 || isRough ? 0 : 1.6) },
    { id: "giraffe", slots: 1, weight: ({ night, isRough }) => (night > 0.5 || isRough ? 0 : 1.3) },
    {
      id: "dustDevil",
      slots: 2,
      weight: ({ clock, dry, rain }) =>
        dry > 0.6 && rain < 0.1 && clock > 10.5 && clock < 16.5 ? 1.2 : 0,
    },
  ];

  // The low sun shines through the crown, most of all when dust is in the air.
  function getRays({ hour, sun, season, weather }) {
    const power = sun.isSun ? hour.lowSun * hour.beams * (0.22 + 0.3 * season.dry) : 0;
    return [sun.x, Math.min(sun.y, 200) - 60, power * (1 - weather.cover), 5];
  }

  function draw(now) {
    const { time, clock, hour, weather, season, cloudTravel, getWind } = now;
    const isRough = weather.rain > 0.5 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawShower(now);
    drawVultures(now);
    drawBrowsers(now);
    drawGrazers(now);
    drawElephants(now);
    const state = { night: hour.night, clock, isRough, rain: weather.rain, dry: season.dry };
    for (const event of getMoments(moments, time, state)) {
      if (event.id === "dustDevil") {
        drawDustDevil(event, now);
      } else {
        drawPassing(event.id, event, event.id === "giraffe" ? GIRAFFE_ROW : TRACK.foot, now);
      }
    }
    drawGuineafowl(now);
    drawResting(now);
    drawHornbill(now);
    drawFireflies(now);
    drawVillage(now);
    return {
      values: {
        uMirror: [HORIZON, 1, 0.75],
        uPuffs: [weather.clouds, cloudTravel * 0.4],
        uGrassWaves: 0.34,
        uRays: getRays(now),
        // Dust stays in the air of the dry season, and makes the far land pale.
        uAir: [0.45 - 0.1 * season.dry, 0.6 + 0.2 * season.dry, 0.72, 26],
      },
      // Dry grass rustles more than green grass. There are no waves here.
      sounds: {
        water: { volume: 0, hertz: 400 },
        leaves: 0.7 + 0.3 * season.dry + 0.2 * getWind(300),
      },
    };
  }

  return { draw };
}
