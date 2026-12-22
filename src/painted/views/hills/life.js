// What lives on the dry hills: a windmill that turns in the real wind, smoke over the village, people on the lane, the olive
// harvest in late autumn, two old friends at a game of backgammon, a flock with its shepherd and his dog, a stork, a hoopoe,
// swallows, a tortoise and a cat on the wall. It follows from the clock and the time of the year alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { makeStanding } from "../../whole/standing.js";
import { makeFloorWay, makeStrolls } from "../../whole/strolls.js";
import { makeWalkers } from "../../whole/walkers.js";

const HORIZON = 148;
// How high our eyes are over the floor, in meters.
const EYE = 3.85;
const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.76, 0.42];
const FIREFLY = [0.8, 1, 0.42];
const OLIVE_COLORS = [
  [0.2, 0.13, 0.2],
  [0.34, 0.4, 0.16],
];

const CLOUDS = [
  { piece: "cloudSoft", x: 420, y: 62, size: 0.9, speed: 0.4, from: 0 },
  { piece: "cloudTiny", x: 640, y: 40, size: 0.9, speed: 0.4, from: 0 },
  { piece: "cloudTower", x: 850, y: 74, size: 0.7, speed: 0.45, from: 0 },
  { piece: "streakLong", x: 200, y: 22, size: 0.9, speed: 0.7, from: 0.15 },
  { piece: "cloudRagged", x: 1010, y: 58, size: 0.9, speed: 0.5, from: 0.3 },
  { piece: "streakMiddle", x: 560, y: 14, size: 1.1, speed: 0.8, from: 0.3 },
  { piece: "cloudLow", x: 330, y: 80, size: 0.8, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 640, y: 50, size: 1, speed: 0.6, from: 0.5 },
];

// The time of the year in months since 1 January, as in the north (yearMonth). A span can run over the new year.
const HARVEST = [9.6, 12.4];
const STORKS = [2.2, 8];
const HOOPOES = [2.9, 9.2];
const SWALLOWS = [2.5, 9.3];
const TORTOISES = [2.3, 6.2];
const FIREFLIES = [4.2, 6.3];

function isIn([from, to], yearMonth) {
  return (yearMonth >= from && yearMonth <= to) || yearMonth + 12 <= to;
}

const MILL = { x: 257.4, y: 43.6, far: getDepth(12.8) };
const CHIMNEYS = [
  { x: 203, y: 86 },
  { x: 108.4, y: 122.5 },
  { x: 152.6, y: 141 },
  { x: 291.7, y: 100 },
  { x: 331.6, y: 118 },
  { x: 161.8, y: 101 },
];

// The lane from the village to the gap in the wall, and then along the terrace, in pixels of the painting.
const LANE = [
  ...[
    [618, 466],
    [655, 481],
    [672, 495],
    [628, 510],
    [580, 526],
    [562, 540],
    [592, 556],
    [588, 568],
  ],
  ...[
    [540, 586],
    [502, 604],
    [500, 624],
    [548, 648],
    [622, 672],
    [664, 700],
    [676, 742],
    [650, 772],
  ],
  ...[
    [560, 788],
    [430, 790],
    [250, 792],
    [-70, 794],
  ],
];
const LANE_WAY = makeFloorWay(
  LANE.map(([x, y]) => ({ x: x / 2.4, foot: (y - 78) / 2.4 })),
  HORIZON,
  EYE,
);
const ROUTE = {
  length: LANE_WAY.length,
  // They come out between the houses.
  at: (meters) => ({ ...LANE_WAY.at(meters), alpha: clamp(meters / 2) }),
  parties: ["woman", "olderCouple", "dogMan", "family", "boy", "olderWoman", "dad"],
  stops: [{ at: LANE_WAY.length - 13, wait: [10, 40] }],
  share: 0.8,
};

const FADE_HOURS = 0.006;
const getShare = ([from, to], clock) => clamp(Math.min(clock - from, to - clock) / FADE_HOURS);

// The harvest under the old tree, with a break at noon.
const HARVEST_HOURS = [
  [8, 12],
  [13, 16.4],
];
const BEATER = { x: 384, foot: 303, beat: 1.5 };
const PICKER = { x: 502, foot: 313 };
const NET = { x: 440, foot: 311 };
const HARVESTED = [
  { piece: "crates", x: 566, foot: 303 },
  { piece: "sack", x: 584, foot: 300 },
  { piece: "sack", x: 595, foot: 303 },
];
// Two old friends sit in the shade of the tree, in the warm months.
const FRIENDS = {
  x: 560,
  foot: 304,
  hours: [
    [10, 12.4],
    [17, 20.2],
  ],
};

// The flock comes out of the village side in the cool hours, and in the hot ones it rests in the shade.
const FLOCK = { speed: 0.9, slice: 38, walk: 9 };
const MEMBERS = [
  { kind: "sheep", x: 34, foot: 289 },
  { kind: "sheep", x: 78, foot: 294 },
  { kind: "goat", x: 122, foot: 287 },
  { kind: "sheep", x: 160, foot: 293 },
  { kind: "sheep", x: 196, foot: 288 },
  { kind: "goat", x: 58, foot: 285 },
];
// The hours of the flock on the terrace: in the hot months, and in the cool ones.
const OUT_HOURS = {
  hot: [
    [6.5, 10],
    [17.6, 20.4],
  ],
  cool: [
    [9, 12.2],
    [13.4, 16.2],
  ],
};
const SHADE_HOURS = [12.5, 16.8];
const SHADE = [
  { x: 520, foot: 304 },
  { x: 556, foot: 309 },
  { x: 592, foot: 303 },
  { x: 540, foot: 317 },
];
const SHEPHERD = { x: 232, foot: 291 };
const DOG = { x: 206, foot: 298 };
// A goat of the village that stretches up to the leaves of an olive tree in the valley.
const CLIMBER = { x: 568, foot: 238.5, round: 90 };

// The farm track behind the wall.
const TRACTOR = { foot: 246, speed: 3.1, from: 720, to: -80 };

const STORK_PLACES = [
  { x: 316, foot: 209, wade: 0.12 },
  { x: 352, foot: 204, wade: 0.12 },
  { x: 60, foot: 236, wade: 0.04 },
  { x: 300, foot: 232, wade: 0.04 },
];
const HOOPOE_PLACES = [
  { x: 352, foot: 306 },
  { x: 236, foot: 318 },
  { x: 396, foot: 322 },
  { x: 214, foot: 303 },
];
const TORTOISE = { from: 372, to: 500, foot: 333, speed: 0.05 };
// The top of the wall, and what lies on it.
const WALL_FAR = getDepth(1.6);
const CAT_PLACES = [
  { x: 324, foot: 249.5, far: WALL_FAR },
  { x: 402, foot: 251.6, far: WALL_FAR },
  { x: 228, foot: 250.6, far: WALL_FAR },
];
const BLOOMS = [
  { x: 372, y: 312 },
  { x: 402, y: 336 },
  { x: 446, y: 326 },
  { x: 492, y: 322 },
  { x: 196, y: 262 },
  { x: 348, y: 258 },
];

export function makeLife({ stage, art, screen }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });
  const strolls = makeStrolls([ROUTE]);
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // The sails turn around the axle, faster in a strong wind. In a storm the miller stops them.
  function drawMill({ time, weather }) {
    const now = time % DAY_SECONDS;
    const speed = weather.isStormy ? 0 : 0.28 + 0.55 * weather.wind;
    const gusts = weather.isStormy ? 0 : 0.6 * Math.sin(now / 7) + 0.35 * Math.sin(now / 3.1);
    const turn = (now * speed + gusts) % (2 * Math.PI);
    const { units } = stage.pieces.sails;
    // A sprite turns around the middle of its lower edge.
    stage.add({
      piece: "sails",
      x: MILL.x - (units / 2) * Math.sin(turn),
      foot: MILL.y + (units / 2) * Math.cos(turn),
      far: MILL.far,
      turn,
    });
  }

  // The stoves of the village: in the cold most of the day, else only when they cook.
  function drawSmoke({ time, clock, season, weather, getWind }) {
    const isCooking = [7.2, 12.4, 19].some((hour) => Math.abs(clock - hour) < 0.9);
    CHIMNEYS.forEach(({ x, y }, chimney) => {
      const isOn = season.isWarm ? isCooking && chimney % 3 === 0 : isCooking || chimney % 2 === 0;
      if (!isOn || weather.isStormy) {
        return;
      }
      const wind = getWind(x);
      for (let i = 0; i < 6; i++) {
        const share = (time / 7 + i / 6 + chimney * 0.31) % 1;
        stage.add({
          piece: "cloudTiny",
          x: x + (3 + 24 * wind) * share + 1.5 * Math.sin(time * 0.6 + i * 2 + chimney),
          foot: y + 1 - 20 * share,
          far: getDepth(12.7),
          mode: MODE.cloud,
          size: 0.035 + 0.14 * share,
          alpha: 0.5 * Math.min(1, share * 8) * (1 - share),
        });
      }
    });
  }

  function drawPeople(now) {
    const { time, clock, season, weather } = now;
    const isWet = weather.rain > 0.3 || weather.snow > 0.3 || weather.isStormy;
    for (const actor of strolls.getActors({ time, clock, isCold: !season.isWarm, isWet })) {
      walkers.draw(actor, { shadow: 0.3 * now.hour.shadow, lean: (actor.x - now.sun.x) * 0.04 });
      if (actor.owner) {
        walkers.drawLeash(actor.owner, actor);
      }
    }
  }

  // She knocks the olives down with a long pole, and he picks them up from the net.
  function drawHarvest(now) {
    const { time, clock, weather, yearMonth } = now;
    if (!isIn(HARVEST, yearMonth) || weather.rain > 0.2 || weather.snow > 0.2) {
      return;
    }
    // Net and crates stay there over noon.
    const day = getShare([HARVEST_HOURS[0][0], HARVEST_HOURS[1][1]], clock);
    if (day === 0 || weather.isStormy) {
      return;
    }
    // It lies flat: as near as its lower edge, and drawn before everybody on it.
    const lies = { far: floor.getFar(NET.foot + 6), order: floor.getFar(NET.foot - 12) };
    stage.add({ piece: "net", x: NET.x, foot: NET.foot + 4, ...lies, alpha: day });
    HARVESTED.forEach(({ piece, ...place }) => floor.draw(piece, { ...place, alpha: day }, now));
    const alpha = Math.max(...HARVEST_HOURS.map((hours) => getShare(hours, clock)));
    if (alpha === 0) {
      return;
    }
    const beat = Math.floor(time / BEATER.beat);
    const rests = getRandom(Math.floor(time / 14), 22) > 0.76;
    const isHigh = rests || (time / BEATER.beat) % 1 < 0.6;
    floor.draw(isHigh ? "beatsHigh" : "beatsLow", { ...BEATER, alpha }, now);
    const isPicking = Math.floor(time / 1.7) % 2 === 0;
    floor.draw(isPicking ? "picksLow" : "picksHigh", { ...PICKER, side: -1, alpha }, now);
    if (!rests) {
      drawFallingOlives(beat, time, alpha);
    }
  }

  // Each blow brings some olives down. They fall faster and faster, and jump once on the net.
  function drawFallingOlives(beat, time, alpha) {
    for (let back = 0; back < 2; back++) {
      const blow = beat - back;
      const seconds = time - (blow + 0.6) * BEATER.beat;
      for (let i = 0; i < 9; i++) {
        const seed = blow * 9 + i;
        const own = seconds - 0.3 * getRandom(seed, 23);
        const top = 208 + 16 * getRandom(seed, 24);
        const ground = 303 + 11 * getRandom(seed, 25);
        const fall = Math.sqrt((ground - top) / 190);
        if (own < 0 || own > fall + 0.4) {
          continue;
        }
        const jump = own > fall ? 3 * Math.sin(((own - fall) / 0.4) * Math.PI) : 0;
        const x = 404 + 44 * getRandom(seed, 26);
        const y = own > fall ? ground - jump : top + 190 * own * own;
        stage.addLine(
          { x, y },
          { x, y: y - 1.5 },
          { width: 1.4, color: OLIVE_COLORS[seed % 2], far: floor.getFar(ground), alpha },
        );
      }
    }
  }

  function drawFriends(now) {
    const { time, clock, season, weather, yearMonth } = now;
    const isBad = weather.rain > 0.1 || weather.snow > 0 || weather.isStormy;
    if (season.at < 0.6 || isBad || isIn(HARVEST, yearMonth)) {
      return;
    }
    const day = Math.floor(time / DAY_SECONDS);
    FRIENDS.hours.forEach((hours, part) => {
      const alpha = getShare(hours, clock);
      if (alpha === 0 || getRandom(day * 2 + part, 27) > 0.85) {
        return;
      }
      const laughs = getRandom(Math.floor(time / 5), 28) > 0.7;
      floor.draw(laughs ? "friendsLaugh" : "friendsPlay", { ...FRIENDS, alpha }, now);
    });
  }

  // They walk in from the left, graze from place to place, and go home the same way.
  function drawFlock(now) {
    const { time, clock, season, weather } = now;
    const isRough = weather.rain > 0.5 || weather.snow > 0.3 || weather.isStormy;
    const spans = season.at > 0.6 ? OUT_HOURS.hot : OUT_HOURS.cool;
    const hours = spans.find(([from, to]) => clock > from && clock < to);
    // On some days they are on another hill.
    const visit = Math.floor(time / DAY_SECONDS) * 2 + spans.indexOf(hours);
    if (hours === undefined || isRough || season.snow > 0.2 || getRandom(visit, 37) > 0.78) {
      return;
    }
    const since = (clock - hours[0]) * 3600;
    const left = (hours[1] - clock) * 3600;
    // How many meters somebody still has to go to his place, or has gone on the way home.
    const getMissing = (x, foot, behind) => {
      const way = (x + 60) / floor.getMeter(foot) + behind;
      return way - Math.min(way, Math.min(since, left) * FLOCK.speed);
    };
    MEMBERS.forEach(({ kind, x: home, foot }, i) => {
      // Not all of them come each time, and nobody has a fixed place.
      if (getRandom(visit, i + 60) > 0.85) {
        return;
      }
      const x = home + 26 * (getRandom(visit, i + 70) - 0.5);
      const missing = getMissing(x, foot, i * 0.7);
      const steps = [`${kind}1`, `${kind}2`];
      if (missing > 0) {
        const piece = steps[Math.floor(missing / 0.32 + i) % 2];
        const at = x - missing * floor.getMeter(foot);
        floor.draw(piece, { x: at, foot, side: since < left ? 1 : -1, wade: 0.05 }, now);
        return;
      }
      const turn = time / FLOCK.slice + getRandom(i, 31);
      const slice = Math.floor(turn);
      const seconds = (turn - slice) * FLOCK.slice;
      // Close to the time to go, they stay at their place, so that nobody jumps.
      const calm = clamp((Math.min(since, left) - 300) / 60);
      const getAcross = (n) => 26 * calm * (getRandom(n, i + 32) - 0.5);
      const [from, to] = [getAcross(slice), getAcross(slice + 1)];
      const isWalking = seconds < FLOCK.walk && calm > 0;
      const eats = kind === "sheep" ? "sheepGrazes" : "goat2";
      const looks = getRandom(Math.floor(time / 9 + i * 0.4), i + 38) > 0.7;
      const piece = isWalking ? steps[Math.floor(time * 1.8 + i) % 2] : looks ? steps[1] : eats;
      const across = from + (to - from) * clamp(seconds / FLOCK.walk);
      floor.draw(piece, { x: x + across, foot, side: to > from ? 1 : -1, wade: 0.05 }, now);
    });
    const missing = getMissing(SHEPHERD.x, SHEPHERD.foot, 5);
    const x = SHEPHERD.x - missing * floor.getMeter(SHEPHERD.foot);
    const walks = Math.floor(missing / 0.7) % 2 === 0 ? "shepherd1" : "shepherd2";
    const isHome = missing > 0 && since > left;
    const side = missing > 0 && !isHome ? 1 : -1;
    floor.draw(missing > 0 ? walks : "shepherdLeans", { x, foot: SHEPHERD.foot, side }, now);
    const dogMissing = getMissing(DOG.x, DOG.foot, 7);
    const dogWalks = Math.floor(dogMissing / 0.4) % 2 === 0 ? "dog1" : "dog2";
    const dogX = DOG.x - dogMissing * floor.getMeter(DOG.foot);
    floor.draw(
      dogMissing > 0 ? dogWalks : "dogLies",
      { x: dogX, foot: DOG.foot, side: isHome || dogMissing === 0 ? -1 : 1 },
      now,
    );
  }

  // In the heat of a summer day some of them lie in the shade of the old tree.
  function drawRestingSheep(now) {
    const { clock, season, weather, yearMonth } = now;
    const alpha = getShare(SHADE_HOURS, clock);
    if (alpha === 0 || season.at < 0.9 || isIn(HARVEST, yearMonth) || weather.rain > 0.3) {
      return;
    }
    SHADE.forEach((place, i) =>
      floor.draw("sheepLies", { ...place, side: i % 2 === 0 ? 1 : -1, alpha, wade: 0.04 }, now),
    );
  }

  function drawClimber(now) {
    const { time, hour, weather } = now;
    const slot = Math.floor(time / CLIMBER.round);
    if (hour.night > 0.2 || weather.isStormy || getRandom(slot, 41) > 0.7) {
      return;
    }
    const seconds = time - slot * CLIMBER.round;
    const alpha = clamp(Math.min(seconds, CLIMBER.round - seconds) / 1.5);
    const climbs = getRandom(Math.floor(time / 11), 42) > 0.4;
    floor.draw(climbs ? "goatClimbs" : "goat2", { ...CLIMBER, alpha, wade: 0.04 }, now);
  }

  // Behind the wall, a woman brings the olives to the press.
  function drawTractor({ seconds, seed }, now) {
    const isBack = getRandom(seed, 43) > 0.5;
    const way = seconds * TRACTOR.speed * floor.getMeter(TRACTOR.foot);
    const x = isBack ? TRACTOR.to + way : TRACTOR.from - way;
    if (x < TRACTOR.to || x > TRACTOR.from) {
      return;
    }
    const side = isBack ? 1 : -1;
    const bump = 0.4 * Math.abs(Math.sin(seconds * 7));
    floor.draw("tractor", { x, foot: TRACTOR.foot, side, up: bump }, now);
    // Smoke from its pipe.
    for (let i = 0; i < 5; i++) {
      const share = (seconds * 0.9 + i / 5) % 1;
      stage.add({
        piece: "cloudTiny",
        x: x + side * (36 - 26 * share),
        foot: TRACTOR.foot - 43 - 14 * share,
        far: floor.getFar(TRACTOR.foot),
        mode: MODE.cloud,
        size: 0.05 + 0.12 * share,
        alpha: 0.4 * Math.min(1, share * 6) * (1 - share),
        snow: 0.4,
      });
    }
  }

  // It walks through the field, stands, and catches a frog or a grasshopper.
  function drawStork(now) {
    const { time, hour, weather, yearMonth } = now;
    if (!isIn(STORKS, yearMonth) || hour.night > 0.4 || weather.isStormy) {
      return;
    }
    const slot = Math.floor(time / 160);
    if (getRandom(slot, 51) > 0.7) {
      return;
    }
    const seconds = time - slot * 160;
    const place = STORK_PLACES[Math.floor(getRandom(slot, 52) * STORK_PLACES.length)];
    const alpha = clamp(Math.min(seconds, 160 - seconds) / 1.5);
    const catches = getRandom(Math.floor(time / 3.7), 53) > 0.66;
    const across = 16 * (getNoise(time / 23, 54) - 0.5);
    const side = getNoise(time / 23 + 0.05, 54) > getNoise(time / 23, 54) ? 1 : -1;
    const piece = catches ? "storkCatches" : "stork";
    floor.draw(piece, { ...place, x: place.x + across, side, alpha }, now);
  }

  // Storks use the warm air over the hill: wide circles, no beat of a wing.
  function drawFlyingStork({ seconds, seed }) {
    const turn = seconds * 0.17 + seed;
    const alpha = clamp(Math.min(seconds, 76 - seconds) / 2);
    for (let i = 0; i < 2; i++) {
      const own = turn + i * 2.4;
      stage.add({
        piece: "storkFlies",
        x: 380 + 34 * i + (92 + 20 * i) * Math.cos(own),
        foot: 52 + 17 * Math.sin(own) - 0.15 * seconds,
        far: getDepth(14 + 4 * Math.sin(own)),
        size: 0.32 + 0.07 * Math.sin(own),
        side: Math.sin(own) > 0 ? -1 : 1,
        alpha,
      });
    }
  }

  function drawHoopoe(now) {
    const { time, hour, weather, yearMonth } = now;
    const isBad = weather.rain > 0.3 || weather.isStormy;
    if (!isIn(HOOPOES, yearMonth) || hour.night > 0.2 || isBad) {
      return;
    }
    const slot = Math.floor(time / 74);
    if (getRandom(slot, 61) > 0.7) {
      return;
    }
    const seconds = time - slot * 74;
    const { x, foot } = HOOPOE_PLACES[Math.floor(getRandom(slot, 62) * HOOPOE_PLACES.length)];
    const side = getRandom(slot, 63) > 0.5 ? 1 : -1;
    // It runs a bit, then looks for grubs in the ground.
    const runs = Math.floor(seconds / 9) + clamp((seconds % 9) / 1.4);
    const isRunning = seconds % 9 < 1.4;
    const isUp = isRunning || getRandom(Math.floor(time / 0.6), 64) > 0.62;
    floor.draw(
      isUp ? "hoopoe" : "hoopoePecks",
      {
        x: x + side * 6 * runs,
        foot,
        side,
        up: isRunning ? 0.8 * Math.abs(Math.sin(seconds * 12)) : 0,
        alpha: clamp(Math.min(seconds, 74 - seconds) / 0.8),
        wade: 0.08,
      },
      now,
    );
  }

  // Fast bows over the terrace and around the houses, after flies.
  function drawSwallows({ time, hour, weather, yearMonth }) {
    const isBad = weather.rain > 0.5 || weather.isStormy;
    if (!isIn(SWALLOWS, yearMonth) || hour.night > 0.15 || isBad) {
      return;
    }
    const getPlace = (i, when) => ({
      x: 320 + 360 * Math.sin(when * (0.31 + 0.04 * i) + i * 1.9),
      y:
        128 +
        74 * Math.sin(when * (0.47 + 0.05 * i) + i * 2.7) +
        30 * (getNoise(when / 2, i) - 0.5),
    });
    for (let i = 0; i < 5; i++) {
      const own = getPlace(i, time);
      const next = getPlace(i, time + 0.12);
      const side = next.x > own.x ? 1 : -1;
      const beats = getNoise(time * 0.9, 70 + i) > 0.42;
      const isUp = beats && Math.floor(time * 11 + i) % 2 === 0;
      const near = 0.5 + 0.5 * Math.sin(time * 0.23 + i * 1.3);
      stage.add({
        piece: isUp ? "swallowUp" : "swallowDown",
        x: own.x,
        foot: own.y,
        far: getDepth(9 - 7.6 * near),
        size: 0.42 + 0.55 * near,
        side,
        turn: Math.max(-0.6, Math.min(0.6, (next.y - own.y) * 0.14)) * side,
      });
    }
  }

  function drawTortoise(now) {
    const { time, hour, weather, yearMonth } = now;
    if (!isIn(TORTOISES, yearMonth) || hour.night > 0.1 || weather.rain > 0.3) {
      return;
    }
    const { from, to, foot, speed } = TORTOISE;
    const pace = speed * floor.getMeter(foot);
    const round = ((to - from) / pace) * 1.6;
    const seconds = time % (2 * round);
    const isBack = seconds > round;
    // It stops to eat half of the time.
    const own = seconds % round;
    const part = Math.floor(own / 16);
    const walked = Math.min(to - from, (part * 10 + Math.min(10, own % 16)) * pace);
    const isWalking = own % 16 < 10 && walked < to - from;
    const picture = isWalking ? Math.floor(own / 0.9) % 2 : 0;
    floor.draw(
      picture === 0 ? "tortoise1" : "tortoise2",
      { x: isBack ? to - walked : from + walked, foot, side: isBack ? -1 : 1, wade: 0.12 },
      now,
    );
  }

  function drawCat({ time, clock, weather, hour }) {
    if (weather.rain > 0.1 || weather.snow > 0.1 || weather.isStormy) {
      return;
    }
    const slot = Math.floor(time / 420);
    if (getRandom(slot, 81) > 0.75) {
      return;
    }
    const seconds = time - slot * 420;
    const place = CAT_PLACES[Math.floor(getRandom(slot, 82) * CAT_PLACES.length)];
    // It sleeps in the heat, and sits up in the evening.
    const sleeps = clock > 11 && clock < 17 && getRandom(slot, 83) > 0.3;
    const washes = getRandom(Math.floor(time / 8), 84) > 0.6 && Math.floor(time * 1.6) % 2 === 0;
    const side = getRandom(slot, 85) > 0.5 ? 1 : -1;
    const alpha = clamp(Math.min(seconds, 420 - seconds) / 1.2);
    stage.add({
      piece: sleeps ? "catSleeps" : washes ? "catWashes" : "cat",
      ...place,
      side,
      alpha,
    });
    if (hour.night > 0.6 && !sleeps && !washes) {
      const { units } = stage.pieces.cat;
      const eye = { x: place.x + side * 3.4, y: place.foot - 0.8 * units };
      stage.addGlow({
        ...eye,
        radius: 1,
        color: FIREFLY,
        far: WALL_FAR - 0.01,
        alpha: 0.5 * alpha,
      });
    }
  }

  function drawButterflies({ time, hour, weather, season }) {
    const isTime = season.at > 0.5 && season.dry < 0.6;
    if (!isTime || hour.night > 0.1 || weather.rain > 0.1 || weather.isStormy) {
      return;
    }
    for (let i = 0; i < 3; i++) {
      const at = time / 19 + i * 0.37;
      const number = Math.floor(at);
      const share = clamp((at - number) * 2.2);
      const pick = (n) => BLOOMS[Math.floor(getRandom(n, 91 + i) * BLOOMS.length)];
      const [from, to] = [pick(number), pick(number + 1)];
      const isFlying = share < 1 && from !== to;
      const open = 4 * share * (1 - share);
      const flutter = isFlying ? 3 * Math.sin(time * 6 + i) + 20 * open : 0;
      const beat = Math.floor(time * (isFlying ? 9 : 0.8) + i) % 2 === 0;
      const y = from.y + (to.y - from.y) * share - flutter;
      stage.add({
        piece: beat ? "butterflyOpen" : "butterflyClosed",
        x: from.x + (to.x - from.x) * share + 7 * Math.sin(time * 1.3 + i * 2) * open,
        foot: y,
        far: floor.getFar(Math.max(from.y, to.y) + 6),
        size: 0.5 + 0.004 * (y - 200),
        side: to.x > from.x ? 1 : -1,
      });
    }
  }

  function drawFireflies({ time, hour, weather, yearMonth }) {
    if (!isIn(FIREFLIES, yearMonth) || hour.night < 0.3 || weather.rain > 0.2) {
      return;
    }
    for (let i = 0; i < 18; i++) {
      const blink = Math.sin(time * (0.8 + 0.6 * getRandom(i, 101)) + i * 2.3);
      if (blink < 0.2) {
        continue;
      }
      const foot = 215 + 120 * getRandom(i, 102);
      stage.addGlow({
        x: 40 + 560 * getRandom(i, 103) + 8 * Math.sin(time / 4 + i),
        y: foot - 6 - 12 * getNoise(time / 5, i),
        radius: 1.2 + foot * 0.008,
        color: FIREFLY,
        far: floor.getFar(foot + 6),
        alpha: 0.75 * hour.night * (blink - 0.2),
        star: 2,
      });
    }
  }

  // The lamps on the steps of the village.
  function drawLights({ hour }) {
    if (hour.lamp > 0) {
      for (const { x, y } of [
        { x: 247, y: 146 },
        { x: 238, y: 122 },
        { x: 262, y: 64 },
        { x: 176, y: 128 },
        { x: 342, y: 145 },
      ]) {
        const light = { color: WARM, far: getDepth(12.6), alpha: 0.8 * hour.lamp };
        stage.addGlow({ x, y, radius: 5, ...light, star: 1.6 });
      }
    }
  }

  const moments = [
    {
      id: "tractor",
      slots: 1,
      weight: ({ isHarvest, clock, isRough }) =>
        isHarvest && !isRough && clock > 8 && clock < 17.2 ? 1.5 : 0,
    },
    {
      id: "storks",
      slots: 3,
      weight: ({ hasStorks, clock, isRough }) =>
        hasStorks && !isRough && clock > 9.5 && clock < 18 ? 1.6 : 0,
    },
  ];

  // Cicadas sing in the heat of a summer day, all at once, and stop for a moment all at once.
  function getCicadas({ time, hour, season, weather }) {
    const heat = step(season.at, 0.92, 1) * step(season.dry, 0.25, 0.6) * hour.beams;
    const swell = step(getNoise(time / 11, 7), 0.22, 0.4);
    return heat * (1 - weather.rain) * (1 - hour.lowSun) * (0.35 + 0.65 * swell);
  }

  function draw(now) {
    const { time, clock, weather, season, yearMonth, getWind } = now;
    const isRough = weather.rain > 0.4 || weather.snow > 0.3 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawMill(now);
    drawSmoke(now);
    drawPeople(now);
    drawHarvest(now);
    drawFriends(now);
    drawFlock(now);
    drawRestingSheep(now);
    drawClimber(now);
    const state = {
      clock,
      isRough,
      isHarvest: isIn(HARVEST, yearMonth),
      hasStorks: isIn(STORKS, yearMonth),
    };
    for (const event of getMoments(moments, time, state)) {
      if (event.id === "tractor") {
        drawTractor(event, now);
      } else {
        drawFlyingStork(event);
      }
    }
    drawStork(now);
    drawHoopoe(now);
    drawSwallows(now);
    drawTortoise(now);
    drawCat(now);
    drawButterflies(now);
    drawFireflies(now);
    drawLights(now);
    return {
      values: {
        uGrassWaves: 0.3,
        // The first anemones open in February, the poppies in April.
        uBloom: step(yearMonth, 1.4, 3.5) * (1 - step(yearMonth, 5.4, 6.6)),
      },
      sounds: {
        water: { volume: 0, hertz: 400 },
        leaves: 0.55 + 0.35 * season.dry + 0.2 * getWind(480),
        cicadas: getCicadas(now),
      },
    };
  }

  return { draw };
}
