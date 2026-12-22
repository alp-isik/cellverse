// What lives in the high dry land: a herd that leaves its corral in the morning, grazes, drinks at noon and comes home in the
// evening with its herder and her dog, wild animals on the plain, birds in the shallow water, a big bird in the warm air,
// somebody who lays a stone on the cairn, riders, a truck and a house with smoke. The Andes, the Himalaya and the oases of
// Inner Asia each have their own. It follows from the clock and the time of the year alone.

import { getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { isIn } from "../../whole/calendar.js";
import { drawCircling } from "../../whole/circling.js";
import { drawClouds } from "../../whole/clouds.js";
import { drawDustDevil, drawTrail } from "../../whole/dust.js";
import { getDepth } from "../../whole/floor.js";
import { getJourney } from "../../whole/journey.js";
import { drawSmoke } from "../../whole/smoke.js";
import { makeStanding } from "../../whole/standing.js";
import {
  CAIRN_AT,
  CAIRN_FOOT,
  EYE,
  FLAG_LINES,
  HORIZON,
  HOUSE,
  PASS_WAY,
  PASTURES,
  RIDE_WAY,
  SCHOOL_WAY,
  SHALLOWS,
  STONE,
  TRACK,
  WILD_AT,
  WILD_WAY,
  makeHerdWay,
} from "./places.js";

const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.74, 0.4];

const CLOUDS = [
  { piece: "cloudTower", x: 250, y: 96, size: 1, speed: 1, from: 0 },
  { piece: "cloudTiny", x: 520, y: 40, size: 1.1, speed: 1.2, from: 0 },
  { piece: "cloudSoft", x: 760, y: 118, size: 0.8, speed: 0.6, from: 0 },
  { piece: "cloudLow", x: 330, y: 134, size: 0.6, speed: 0.42, from: 0 },
  { piece: "cloudRagged", x: 960, y: 72, size: 1.2, speed: 1.1, from: 0.1 },
  { piece: "streakLong", x: 110, y: 30, size: 1, speed: 1.3, from: 0.15 },
  { piece: "cloudTower", x: 640, y: 128, size: 0.8, speed: 0.7, from: 0.25 },
  { piece: "cloudLow", x: 900, y: 110, size: 1.5, speed: 0.9, from: 0.4 },
  { piece: "cloudRagged", x: 80, y: 126, size: 1.2, speed: 0.75, from: 0.5 },
];

// The pictures of each animal of a herd. meters: how long a step is.
const ANIMALS = {
  llama: { walks: ["llama1", "llama2"], grazes: "llamaGrazes", lies: "llamaLies", meters: 0.6 },
  alpaca: { walks: ["alpaca"], grazes: "alpacaGrazes", lies: "alpaca", meters: 0.4 },
  yak: { walks: ["yak1", "yak2"], grazes: "yakGrazes", lies: "yakLies", meters: 0.6 },
  goat: { walks: ["goat"], grazes: "goatGrazes", lies: "goat", meters: 0.35 },
  sheep: { walks: ["sheep1", "sheep2"], grazes: "sheepGrazes", lies: "sheep2", meters: 0.32 },
};

// Who is at home where. windows: their places on the house, in units of the sprite from its foot.
const LANDS = {
  andes: {
    herd: ["llama", "alpaca", "llama", "alpaca", "llama", "alpaca", "llama"],
    wild: "vicuna",
    soarer: { piece: "condor", size: 0.42 },
    shoreBird: { stands: "flamingo", feeds: "flamingoFeeds", months: [0, 12], count: 7 },
    looksOut: { piece: "viscacha", months: [0, 12] },
    house: "houseAndes",
    chimney: { x: 70, y: 98 },
    windows: [
      { x: -42, y: 43 },
      { x: 87, y: 43 },
    ],
  },
  himalaya: {
    herd: ["yak", "yak", "goat", "yak", "goat", "yak", "goat"],
    wild: "kiang",
    soarer: { piece: "beardedVulture", size: 0.4 },
    shoreBird: { stands: "goose", feeds: "goose", months: [3.2, 9.9], count: 5, flies: true },
    looksOut: { piece: "marmot", months: [3.6, 9.4] },
    house: "houseTibet",
    chimney: { x: 110, y: 186 },
    windows: [
      { x: -51, y: 117 },
      { x: 83, y: 117 },
      { x: -61, y: 45 },
      { x: 97, y: 45 },
    ],
    hasFlags: true,
  },
  innerAsia: {
    herd: ["sheep", "goat", "sheep", "sheep", "goat", "sheep", "sheep"],
    wild: "camel",
    soarer: { piece: "beardedVulture", size: 0.4 },
    shoreBird: null,
    looksOut: { piece: "marmot", months: [3.6, 9.4] },
    house: "houseOasis",
    chimney: { x: 60, y: 108 },
    windows: [
      { x: -71, y: 48 },
      { x: 71, y: 48 },
    ],
  },
};

export function getLand({ latitude, longitude }) {
  if (longitude < -30) {
    return "andes";
  }
  const isPamir = longitude < 76.5 || (latitude > 36.3 && longitude < 84);
  return isPamir || latitude > 38.5 ? "innerAsia" : "himalaya";
}

// The day of the herd: at each hour it sets out for its next place.
const HERD_DAY = [
  { hour: 6.9, from: "corral", to: "morning", isOut: true },
  { hour: 11.6, from: "morning", to: "shore" },
  { hour: 14.2, from: "shore", to: "evening" },
  { hour: 17.8, from: "evening", to: "corral", isHome: true },
];
const HERD_SPEED = 0.9;
// The places of the animals around the middle of the herd, in units, and how many seconds later each one goes.
const SPOTS = [
  { x: -30, y: 1 },
  { x: -13, y: -5 },
  { x: 4, y: 3 },
  { x: 17, y: -4 },
  { x: 33, y: 0 },
  { x: -20, y: 7 },
  { x: 22, y: 7 },
];
const DELAY = 3.4;
// On the pasture they stand farther apart than in the corral.
const APART = { corral: 1, morning: 2, shore: 1.5, evening: 1.7 };

// The day of the herder: from her door to the gate, with the herd, and home again. Between two hours she stands there.
const NEAR_GATE = { x: 138, foot: 257 };
const DOOR = { x: HOUSE.x, foot: HOUSE.foot + 0.6 };
const HERDER_DAY = [
  { hour: 6.7, from: DOOR, to: NEAR_GATE },
  { hour: 6.92, from: NEAR_GATE, to: { x: 262, foot: 281 } },
  { hour: 11.62, from: { x: 262, foot: 281 }, to: { x: 252, foot: 218 } },
  { hour: 14.22, from: { x: 252, foot: 218 }, to: { x: 178, foot: 277 } },
  { hour: 17.82, from: { x: 178, foot: 277 }, to: NEAR_GATE },
  { hour: 18.1, from: NEAR_GATE, to: DOOR },
];
const DOG_ASIDE = { x: -24, y: 5 };

const VICUNAS = [
  { gap: 0, nearer: 0 },
  { gap: 3.6, nearer: 2.5 },
  { gap: 5.4, nearer: -1.5 },
  { gap: 8.2, nearer: 1 },
];
const CAMELS = [
  { gap: 0, nearer: 0 },
  { gap: 4.2, nearer: 1 },
  { gap: 8.6, nearer: -0.5 },
];
const KIANGS = [
  { x: 334, foot: 233 },
  { x: 356, foot: 228 },
  { x: 383, foot: 236 },
];

// The 5 colors of the flags, in their order: blue, white, red, green, yellow.
const FLAGS = [
  [0.16, 0.36, 0.72],
  [0.94, 0.94, 0.92],
  [0.78, 0.17, 0.15],
  [0.2, 0.52, 0.28],
  [0.95, 0.76, 0.2],
];
const ROPE = [0.42, 0.34, 0.28];

// From this much snow on, the ground counts as white.
const SNOW_COVER = 0.3;
// So much of the day ends before a storm: then the herd is in its corral.
const isRough = (weather) => weather.isStormy || weather.rain > 0.7 || weather.snow > 0.5;

// How many meters of a way somebody of the herd has walked.
const getWalked = (way, seconds) => Math.min(way.length, Math.max(0, seconds * HERD_SPEED));

export function makeLife({ stage }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });
  const ways = new Map();

  // The way of one animal between two places. It is the same every day, so it is kept.
  function getWay(key, make) {
    if (!ways.has(key)) {
      ways.set(key, make());
    }
    return ways.get(key);
  }

  function drawOnWay(
    way,
    meters,
    { pieces, meters: long, isBack = false, nearer = 0, up = 0 },
    now,
  ) {
    const { x, foot, side } = way.at(meters);
    const piece = pieces[Math.floor(meters / long) % pieces.length];
    const place = { x, foot: foot + nearer, side: isBack ? -side : side, wade: 0.04, up };
    floor.draw(piece, place, now);
  }

  // Which part of the day it is, and how many seconds ago it began: the last one goes on through the night.
  function getPart(day, clock) {
    const index = day.findLastIndex(({ hour }) => hour <= clock);
    const part = day.at(index);
    return { index, part, seconds: ((clock - part.hour + 24) % 24) * 3600 };
  }

  function drawHerd(now, { herd }) {
    const { time, clock, weather, season } = now;
    const { index, part, seconds } = getPart(HERD_DAY, clock);
    const staysIn = isRough(weather) || season.snow > 0.75;
    herd.forEach((name, i) => {
      const animal = ANIMALS[name];
      const getSpot = (place) => ({
        x: PASTURES[place].x + SPOTS[i].x * APART[place],
        foot: PASTURES[place].foot + SPOTS[i].y * (place === "shore" ? 0.35 : 1),
      });
      const way = getWay(`${index} ${i}`, () =>
        makeHerdWay(getSpot(part.from), getSpot(part.to), part),
      );
      const meters = getWalked(way, seconds - i * DELAY);
      const isMoving = meters > 0 && meters < way.length;
      if (isMoving && !staysIn) {
        const up =
          animal.walks.length === 1 ? 0.35 * Math.abs(Math.sin((meters / 0.4) * Math.PI)) : 0;
        drawOnWay(way, meters, { pieces: animal.walks, meters: animal.meters, up }, now);
        return;
      }
      const isThere = meters > 0 && !staysIn;
      const place = staysIn ? "corral" : isThere ? part.to : part.from;
      const looks = getRandom(Math.floor(time / 11 + i * 0.4), i + 11) > 0.7;
      const rests = place === "corral" ? i % 3 !== 2 : clock > 12.5 && clock < 14.2 && i % 2 === 0;
      const piece = rests
        ? animal.lies
        : looks || place === "corral"
          ? animal.walks.at(-1)
          : animal.grazes;
      const side = getRandom(Math.floor(time / 190), i + 21) > 0.5 ? 1 : -1;
      floor.draw(piece, { ...getSpot(place), side, wade: 0.05 }, now);
    });
  }

  // Her dog walks beside her, and sleeps at the gate.
  function drawHerder(now) {
    const { clock, weather, season } = now;
    const { index, part, seconds } = getPart(HERDER_DAY, clock);
    const staysIn = isRough(weather) || season.snow > 0.75;
    const isLast = index === -1 || index === HERDER_DAY.length - 1;
    const way = getWay(`herder ${index}`, () => makeHerdWay(part.from, part.to));
    const meters = getWalked(way, seconds - 6);
    const isMoving = meters > 0 && meters < way.length;
    if (staysIn || (isLast && meters >= way.length)) {
      const at = { x: NEAR_GATE.x, foot: NEAR_GATE.foot };
      floor.draw("dogLies", { ...at, side: -1 }, now);
      return;
    }
    const place = way.at(meters);
    const { side } = place;
    if (isMoving) {
      drawOnWay(way, meters, { pieces: ["herder1", "herder2"], meters: 0.62 }, now);
    } else {
      floor.draw("herderLeans", { ...place, side: -1, wade: 0.03 }, now);
    }
    const dog = { x: place.x + DOG_ASIDE.x * side, foot: place.foot + DOG_ASIDE.y, side };
    floor.draw(isMoving ? ["dog1", "dog2"][Math.floor(meters / 0.4) % 2] : "dogLies", dog, now);
  }

  // Vicunas gallop in, graze for a while, and are gone again. Camels walk through, and rest on their way.
  function drawWild(now, { wild }) {
    const { time, hour, weather, season } = now;
    if (weather.isStormy) {
      return;
    }
    if (wild === "kiang") {
      drawKiangs(now);
      return;
    }
    const isCamel = wild === "camel";
    const round = isCamel ? 1500 : 1100;
    const animals = isCamel ? CAMELS : VICUNAS;
    const speed = isCamel ? 1.1 : 7;
    const slot = Math.floor(time / round);
    if (getRandom(slot, 31) > 0.75) {
      return;
    }
    const last = animals.at(-1).gap;
    const stops = [{ at: WILD_AT + last, wait: isCamel ? 700 : 520 }];
    const seconds = time - (slot + 0.25 * getRandom(slot, 32)) * round;
    const lead = getJourney({ length: WILD_WAY.length + last, speed, stops }, seconds);
    if (lead === null) {
      return;
    }
    animals.forEach(({ gap, nearer }, i) => {
      const meters = lead.meters - gap;
      if (meters < 0 || meters > WILD_WAY.length) {
        return;
      }
      if (lead.stop === -1) {
        const pieces = isCamel ? ["camel1", "camel2"] : ["vicunaRuns", "vicuna"];
        const long = isCamel ? 0.9 : 1.5;
        const up = isCamel ? 0 : 0.6 * Math.abs(Math.sin((meters / 1.5) * Math.PI));
        drawOnWay(WILD_WAY, meters, { pieces, meters: long, nearer, up }, now);
        if (!isCamel && season.snow < SNOW_COVER) {
          const { x, foot, side } = WILD_WAY.at(meters);
          const trail = { x: x - side * 4, foot: foot + nearer, side, amount: 0.6 };
          drawTrail(stage, floor, { ...trail, dry: season.dry, seconds: seconds + i }, now);
        }
        return;
      }
      const { x, foot } = WILD_WAY.at(meters);
      const rests = isCamel && (hour.night > 0.5 || i !== 1);
      const piece = rests ? "camelLies" : isCamel ? "camel2" : "vicuna";
      const side = getRandom(Math.floor(time / 40 + i * 0.3), i + 33) > 0.5 ? 1 : -1;
      floor.draw(piece, { x, foot: foot + nearer, side, wade: 0.04 }, now);
    });
  }

  // On some days wild asses stand far out on the plain.
  function drawKiangs(now) {
    const { time } = now;
    if (getRandom(Math.floor(time / DAY_SECONDS), 41) > 0.7) {
      return;
    }
    KIANGS.forEach((place, i) => {
      const side = getRandom(Math.floor(time / 70 + i * 0.3), i + 42) > 0.5 ? 1 : -1;
      floor.draw("kiang", { ...place, side, wade: 0.04 }, now);
    });
  }

  // They stand in the shallow water of the lake, look for food, and walk a few steps now and then.
  function drawShoreBirds(now, { shoreBird }) {
    const { time, hour, yearMonth, season, weather } = now;
    if (shoreBird === null || !isIn(shoreBird.months, yearMonth) || season.ice > 0.1) {
      return;
    }
    const { from, to, foot } = SHALLOWS;
    const day = Math.floor(time / DAY_SECONDS);
    for (let i = 0; i < shoreBird.count; i++) {
      const share = (i + 0.7 * getRandom(day, i + 51)) / shoreBird.count;
      const isFeeding = hour.night < 0.5 && getNoise(time / 13 + i * 5, 52) > 0.42;
      const side = getNoise(time / 60 + i * 9, 53) > 0.5 ? 1 : -1;
      const place = {
        x: from + (to - from) * share,
        foot: foot - 3 * getRandom(i, 54),
        side,
        swim: weather.isStormy ? 0.3 : 0.2,
      };
      floor.draw(isFeeding ? shoreBird.feeds : shoreBird.stands, place, now);
    }
  }

  // Geese over the mountains, in a slanted line.
  function drawGeese({ seconds, seed }) {
    const side = getRandom(seed, 61) > 0.5 ? 1 : -1;
    const way = seconds * 21;
    for (let i = 0; i < 9; i++) {
      const arm = i % 2 === 0 ? 1 : -1;
      const back = Math.ceil(i / 2);
      const along = way - 40 - back * 15;
      stage.add({
        piece: Math.floor(seconds * 3.4 + i * 0.37) % 2 === 0 ? "gooseUp" : "gooseDown",
        x: side > 0 ? along : 640 - along,
        foot: 66 + 6 * Math.sin(seconds * 0.2) + (arm > 0 ? 5 : -3) * back - 0.02 * way,
        far: getDepth(16),
        size: 0.42,
        side,
      });
    }
  }

  // It comes up behind the stone, sits there and looks around.
  function drawLookout(now, { looksOut }) {
    const { time, hour, weather, yearMonth } = now;
    const isBad = weather.rain > 0.2 || weather.snow > 0.2 || weather.isStormy;
    if (!isIn(looksOut.months, yearMonth) || hour.night > 0.3 || isBad) {
      return;
    }
    const round = 90;
    const slot = Math.floor(time / round);
    const seconds = time - slot * round;
    if (getRandom(slot, 71) > 0.7) {
      return;
    }
    const out = step(seconds, 2, 2.7) * (1 - step(seconds, 80, 80.6));
    if (out === 0) {
      return;
    }
    const size = floor.getSize(STONE.foot);
    const tall = stage.pieces[looksOut.piece].units * size;
    stage.add({
      piece: looksOut.piece,
      x: STONE.x,
      foot: STONE.y + 1.5 + (1 - out) * tall,
      // Behind the stone, and before all that lies farther away.
      far: floor.getFar(STONE.foot) + 0.012,
      size,
      side: getRandom(Math.floor(time / 6), 72) > 0.5 ? 1 : -1,
    });
  }

  // On the pass it is the custom to add a stone to the cairn.
  function drawHiker({ seconds }, now) {
    const stops = [{ at: CAIRN_AT, wait: 16 }];
    const at = getJourney({ length: PASS_WAY.length, speed: 1.25, stops }, seconds);
    if (at === null) {
      return;
    }
    if (at.stop === -1) {
      drawOnWay(PASS_WAY, at.meters, { pieces: ["hiker1", "hiker2"], meters: 0.7 }, now);
      return;
    }
    const { x, foot } = PASS_WAY.at(CAIRN_AT);
    const piece = at.waited > 4 && at.waited < 9 ? "hikerLays" : "hiker2";
    floor.draw(piece, { x, foot }, now);
  }

  function drawRider({ seconds, seed }, { pieces, speed, long, dust }, now) {
    const { season, weather } = now;
    const { length } = RIDE_WAY;
    const isBack = getRandom(seed, 81) > 0.5;
    const way = seconds * speed;
    if (way > length) {
      return;
    }
    const meters = isBack ? length - way : way;
    const { x, foot, side } = RIDE_WAY.at(meters);
    const goes = isBack ? -side : side;
    const isDusty = season.snow < SNOW_COVER && weather.rain === 0;
    if (dust > 0 && isDusty) {
      const trail = { x: x - goes * 14, foot, side: goes, amount: dust, dry: season.dry, seconds };
      drawTrail(stage, floor, trail, now);
    }
    drawOnWay(RIDE_WAY, meters, { pieces, meters: long, isBack }, now);
    if (now.hour.lamp > 0) {
      const light = { color: WARM, far: floor.getFar(foot) - 0.004, alpha: 0.8 * now.hour.lamp };
      const size = floor.getSize(foot);
      stage.addGlow({
        x: x + goes * 26 * size,
        y: foot - 32 * size,
        radius: 14,
        ...light,
        star: 2,
      });
    }
  }

  // The girl comes home from school, and goes in at her door.
  function drawGirl({ seconds }, now) {
    const meters = seconds * 1.15;
    if (meters < SCHOOL_WAY.length) {
      drawOnWay(SCHOOL_WAY, meters, { pieces: ["girl1", "girl2"], meters: 0.55 }, now);
    }
  }

  function drawTruck({ seconds, seed }, now) {
    const { foot, left, right } = TRACK;
    const side = getRandom(seed, 91) > 0.5 ? 1 : -1;
    const way = seconds * 6.5 * floor.getMeter(foot);
    if (way > right - left) {
      return;
    }
    const x = side > 0 ? left + way : right - way;
    const { snow, dry } = now.season;
    const trail = {
      amount: 1.5,
      dry: snow > SNOW_COVER ? 0.5 : dry,
      brown: snow > SNOW_COVER ? 0 : 1,
    };
    drawTrail(stage, floor, { x: x - side * 30, foot, side, seconds, ...trail }, now);
    floor.draw("truck", { x, foot, side, up: 0.25 * Math.abs(Math.sin(seconds * 3.1)) }, now);
    if (now.hour.lamp > 0) {
      const light = { color: WARM, far: floor.getFar(foot) - 0.004, alpha: 0.9 * now.hour.lamp };
      stage.addGlow({ x: x + side * 36, y: foot - 9, radius: 11, ...light, star: 2 });
    }
  }

  function drawHouse(now, { house, chimney, windows }) {
    const { clock, season, hour, weather, yearMonth } = now;
    // The poplar has its leaves from April to October.
    const isBare = house === "houseOasis" && !isIn([3.2, 10.2], yearMonth);
    const { x, foot } = HOUSE;
    const size = floor.getSize(foot);
    const far = floor.getFar(foot);
    stage.add({ piece: isBare ? "houseOasisBare" : house, x, foot, far, size, snow: season.snow });
    const cooks = [6.8, 12.4, 18.8].some((at) => Math.abs(clock - at) < 1.1);
    if (cooks && !weather.isStormy) {
      const top = { x: x + chimney.x * size, y: foot - chimney.y * size };
      const look = { high: 34, drift: [4, 34], size: [0.03, 0.16], alpha: 0.45 };
      drawSmoke(stage, { ...top, far: far - 0.004, ...look }, now);
    }
    // They go to bed early.
    if (hour.lamp > 0 && (clock > 16 ? clock < 22.4 : clock > 5.6)) {
      const light = { color: WARM, far: far - 0.008, alpha: 0.8 * hour.lamp };
      for (const place of windows) {
        const at = { x: x + place.x * size, y: foot - place.y * size };
        stage.addGlow({ ...at, radius: 5, ...light, star: 1.6 });
      }
    }
  }

  // Lines of small flags hang from the cairn. The wind lifts each one.
  function drawFlags({ time, getWind }) {
    const far = floor.getFar(CAIRN_FOOT) - 0.004;
    FLAG_LINES.forEach(({ from, to, sag, count }, line) => {
      const getAt = (share) => ({
        x: from.x + (to.x - from.x) * share,
        y:
          from.y +
          (to.y - from.y) * share +
          4 * sag * share * (1 - share) +
          0.8 * Math.sin(time * 1.3 + share * 5) * getWind(from.x),
      });
      for (let i = 0; i < 2 * count; i++) {
        const [a, b] = [getAt(i / (2 * count)), getAt((i + 1) / (2 * count))];
        stage.addLine(a, b, { width: 0.6, color: ROPE, far });
      }
      for (let i = 0; i < count; i++) {
        const at = getAt((i + 0.6) / count);
        const gust = getWind(at.x);
        const flutter = Math.sin(time * (5 + 3 * gust) + i * 1.7 + line);
        const lean = 0.9 + 4.4 * gust + 1.1 * flutter * (0.4 + gust);
        const middle = { x: at.x + 0.42 * lean, y: at.y + 3.3 };
        const color = FLAGS[i % FLAGS.length];
        const fold = 0.86 + 0.14 * flutter;
        stage.addLine(at, middle, { width: 5, color: color.map((c) => c * 0.98), far });
        const end = { x: at.x + lean, y: at.y + 6.5 - 0.5 * gust };
        stage.addLine({ x: middle.x, y: middle.y - 0.5 }, end, {
          width: 5,
          color: color.map((c) => c * fold),
          far,
        });
      }
    });
  }

  const isDay = ({ night, isRough: isBad }) => night < 0.2 && !isBad;
  const moments = [
    { id: "hiker", slots: 2, weight: (state) => (isDay(state) && !state.isDeep ? 1.4 : 0) },
    { id: "motorbike", slots: 1, weight: (state) => (state.night < 0.7 && !state.isRough ? 1 : 0) },
    { id: "cyclist", slots: 1, weight: (state) => (isDay(state) && !state.isWhite ? 0.8 : 0) },
    { id: "girl", slots: 2, weight: (state) => (state.isSchoolOut && !state.isRough ? 3 : 0) },
    { id: "truck", slots: 1, weight: ({ isRough: isBad }) => (isBad ? 0 : 0.7) },
    { id: "soarer", slots: 3, weight: (state) => (isDay(state) ? 1.2 : 0) },
    { id: "dust", slots: 2, weight: (state) => (state.isDusty && isDay(state) ? 1.1 : 0) },
    { id: "geese", slots: 2, weight: (state) => (state.hasGeese && isDay(state) ? 1 : 0) },
  ];

  function drawEvents(now, { soarer, shoreBird }) {
    const { time, clock, hour, weather, season, yearMonth } = now;
    const state = {
      night: hour.night,
      isRough: weather.rain > 0.5 || weather.snow > 0.5 || weather.isStormy,
      isWhite: season.snow > SNOW_COVER,
      isDeep: season.snow > 0.75,
      isSchoolOut: (clock > 12.6 && clock < 14) || (clock > 16 && clock < 17.2),
      isDusty:
        season.dry > 0.6 && season.snow < 0.1 && weather.rain === 0 && clock > 11 && clock < 16,
      hasGeese: shoreBird?.flies === true && isIn(shoreBird.months, yearMonth),
    };
    const draws = {
      hiker: (event) => drawHiker(event, now),
      motorbike: (event) =>
        drawRider(event, { pieces: ["motorbike"], speed: 7, long: 1, dust: 0.9 }, now),
      cyclist: (event) =>
        drawRider(event, { pieces: ["cyclist1", "cyclist2"], speed: 3.4, long: 1.7, dust: 0 }, now),
      girl: (event) => drawGirl(event, now),
      truck: (event) => drawTruck(event, now),
      soarer: (event) => drawCircling(stage, { ...soarer, x: 210, y: 76, count: 1, ...event }),
      dust: (event) => drawDustDevil(stage, floor, { x: 60, foot: 224, ...event }, now),
      geese: (event) => drawGeese(event),
    };
    for (const event of getMoments(moments, time, state)) {
      draws[event.id](event);
    }
  }

  function draw(now) {
    const { weather, season, hour, clock, cloudTravel, getWind } = now;
    const home = LANDS[getLand(now.place)];
    drawClouds(stage, CLOUDS, now);
    drawHouse(now, home);
    drawShoreBirds(now, home);
    drawWild(now, home);
    drawHerd(now, home);
    drawHerder(now);
    drawLookout(now, home);
    if (home.hasFlags) {
      drawFlags(now);
    }
    drawEvents(now, home);
    const heat = step(clock, 10.5, 12.5) * (1 - step(clock, 15.5, 17.5)) * (1 - weather.cover);
    const calm = 1 - season.ice;
    return {
      values: {
        // The lake shows the mountains behind it.
        uMirror: [168, 1.7, 0.62],
        uPuffs: [Math.max(0.3, weather.clouds), cloudTravel * 0.4],
        uBloom: step(season.dry, 0.5, 0.15) * (1 - season.snow),
        uDry: 0,
        uOwnWater: 0.42,
        uGrassWaves: 0.4 * (1 - season.snow) * (1 - 0.6 * season.dry),
        uHeat: 0.3 * heat * season.dry * hour.beams * (1 - season.snow),
      },
      sounds: {
        isSilentNight: true,
        // Small waves on a big lake far away, and wind in dry grass.
        water: { volume: 0.012 * calm, hertz: 640 },
        leaves: 0.55 + 0.3 * getWind(300),
      },
    };
  }

  return { draw };
}
