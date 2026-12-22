// What lives at the coast of the tundra, near both poles: seals on the ice, people with a sledge, a snowmobile or a fish
// crate, houses with lit windows and a small plane. The Arctic has reindeer, musk oxen, foxes, walruses and polar bears, each
// only where it really lives (see lands.js), and Antarctica has penguins, skuas and a station that sends up its weather
// balloon. What swims and floats is in water-life.js. It follows from the clock and the time of the year alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawBlowingSnow } from "../../whole/blowing-snow.js";
import { isIn } from "../../whole/calendar.js";
import { drawClouds } from "../../whole/clouds.js";
import { drawTrail } from "../../whole/dust.js";
import { getDepth } from "../../whole/floor.js";
import { getJourney } from "../../whole/journey.js";
import { drawPercher } from "../../whole/percher.js";
import { drawSmoke } from "../../whole/smoke.js";
import { makeStanding } from "../../whole/standing.js";
import { getHome } from "./lands.js";
import {
  BALLOON_WAY,
  BEAR_WAY,
  COLONY,
  EMPERORS,
  EYE,
  FOX_BED,
  FOX_WAY,
  HEADLAND_AWAY,
  HOME,
  HORIZON,
  MEADOW,
  MUSK_OXEN,
  PENGUIN_WAY,
  RIDE_WAY,
  SEALS,
  SHORE_WAY,
  SKUA_PERCHES,
  SLOPE,
  STATION_WAY,
  WALRUSES,
  WATER_EDGE,
} from "./places.js";
import { makeWaterLife } from "./water-life.js";

const DAY_SECONDS = 24 * 3600;
const WARM = [1, 0.76, 0.42];

const CLOUDS = [
  { piece: "cloudLow", x: 330, y: 118, size: 0.9, speed: 0.4, from: 0 },
  { piece: "streakLong", x: 520, y: 52, size: 1.2, speed: 0.8, from: 0 },
  { piece: "cloudTiny", x: 740, y: 92, size: 0.8, speed: 0.5, from: 0 },
  { piece: "streakMiddle", x: 120, y: 30, size: 1.2, speed: 0.9, from: 0 },
  { piece: "cloudSoft", x: 930, y: 104, size: 1, speed: 0.6, from: 0.1 },
  { piece: "cloudLow", x: 640, y: 80, size: 1.7, speed: 0.75, from: 0.3 },
  { piece: "cloudRagged", x: 210, y: 110, size: 1.2, speed: 0.6, from: 0.4 },
  { piece: "cloudTower", x: 860, y: 126, size: 0.9, speed: 0.5, from: 0.5 },
];

// When each of them is there, in months as in the north: in the south, 6 is January (see calendar.js).
const TERNS = [4.6, 7.8];
const SNOW_GEESE = [
  [4.3, 5.3],
  [7.8, 9.2],
];
const WHALE_SUMMER = [4.8, 9.4];
const WALRUS_SUMMER = [5.6, 9];
const ADELIES = [3.5, 8.1];
const EMPEROR_WINTER = [8.2, 17];
const SKUAS = [3.8, 8.8];
const ORCAS = [5, 8.4];

// The lit windows and the chimneys of each home: from their pixels on the sheet to units of its sprite, from the middle of
// its foot.
const toSprite = (unit, middle, places) =>
  places.map(([x, y]) => ({ x: (x - middle) / unit, y: (971 - y) / unit }));
const HOMES = {
  settlement: {
    // prettier-ignore
    windows: toSprite(0.656, 373, [
      [110, 873], [82, 918], [206, 850], [274, 886], [256, 918], [411, 869], [385, 917], [480, 847], [619, 852],
      [590, 921], [657, 920],
    ]),
    // prettier-ignore
    chimneys: toSprite(0.656, 373, [[133, 824], [244, 802], [352, 841], [596, 809]]),
  },
  station: {
    // prettier-ignore
    windows: toSprite(0.52, 1147, [
      [831, 895], [854, 895], [902, 895], [1007, 895], [1030, 895], [1077, 895], [1174, 895], [1221, 895], [1245, 895],
      [1311, 895], [1356, 895], [1379, 895],
    ]),
    chimneys: toSprite(0.52, 1147, [[872, 842]]),
  },
};

// From this much snow on, the ground counts as white, and from this much ice on, it carries an animal.
const SNOW_COVER = 0.5;
const FIRM_ICE = 0.7;

// South of this latitude nothing green grows. South Georgia lies north of it.
const ANTARCTICA_BELOW = -60;

const REINDEER = [
  { gap: 0, nearer: 0 },
  { gap: 2.2, nearer: 3 },
  { gap: 3.6, nearer: -4 },
  { gap: 5.4, nearer: 1 },
  { gap: 7, nearer: -2 },
];
const HERD = { round: 1700, speed: 1.2, wait: 900 };
// People are out between these hours, and the reindeer are gone before the first one comes.
const MORNING = 7;
const EVENING = 22;
const DAWN = MORNING - 0.4;

// The hours when a weather balloon goes up.
const BALLOON_HOURS = [11.25, 23.25];

const PENGUIN_SPEED = 0.75;
// A new one sets out this often, in seconds, when it does at all.
const PENGUIN_EVERY = 13;
const setsOut = (slot) => getRandom(slot, 65) <= 0.72;
const comesBack = (slot) => getRandom(slot, 66) > 0.55;

// Who comes now and then. weight: how often, for the state of getState.
const isOut = ({ isRough }) => !isRough;
const MOMENTS = [
  { id: "woman", slots: 3, weight: (s) => (s.isArctic && s.isAwake && isOut(s) ? 1.2 : 0) },
  {
    id: "fisher",
    slots: 3,
    weight: (s) => (s.isArctic && s.isAwake && s.isOpen && isOut(s) ? 1 : 0),
  },
  { id: "boy", slots: 3, weight: (s) => (s.isArctic && s.isSledgeTime && isOut(s) ? 1.6 : 0) },
  { id: "snowmobile", slots: 1, weight: (s) => (s.isArctic && s.isWhite && s.isAwake ? 1.1 : 0) },
  { id: "sled", slots: 2, weight: (s) => (s.hasSled && s.isWhite && isOut(s) ? 1.8 : 0) },
  { id: "scientist", slots: 3, weight: (s) => (!s.isArctic && s.isAwake && isOut(s) ? 1 : 0) },
  { id: "vehicle", slots: 3, weight: (s) => (!s.isArctic && s.isWhite ? 0.9 : 0) },
  { id: "plane", slots: 1, weight: (s) => (s.isAwake && isOut(s) ? 0.35 : 0) },
  {
    id: "boat",
    slots: 3,
    weight: (s) => (s.isArctic && s.isOpen && s.isAwake && isOut(s) ? 1 : 0),
  },
  { id: "whale", slots: 3, weight: (s) => (s.hasWhale && isOut(s) ? 1.4 : 0) },
  { id: "orcas", slots: 3, weight: (s) => (s.hasOrcas && isOut(s) ? 0.8 : 0) },
  { id: "fox", slots: 2, weight: (s) => (s.isArctic && isOut(s) ? 0.9 : 0) },
  { id: "bear", slots: 5, weight: (s) => (s.hasBear ? 1 : 0) },
  { id: "geese", slots: 2, weight: (s) => (s.hasGeese && isOut(s) ? 1.6 : 0) },
];

function getState({ clock, weather, season, yearMonth }, home) {
  const { isSouth = false, isIceCap = false } = home;
  const isWhite = season.snow > SNOW_COVER;
  return {
    isArctic: !isSouth,
    isRough: weather.rain > 0.5 || weather.snow > 0.5 || weather.isStormy,
    isAwake: clock > MORNING && clock < EVENING,
    isWhite,
    isOpen: season.ice < 0.2,
    isSledgeTime: isWhite && clock > 13 && clock < 18.5,
    hasSled: home.hasSled === true,
    hasWhale: home.whale !== null && season.ice < 0.2 && isIn(WHALE_SUMMER, yearMonth),
    hasOrcas: isSouth && !isIceCap && season.ice < 0.4 && isIn(ORCAS, yearMonth),
    hasBear: home.hasBears === true && season.ice > FIRM_ICE,
    hasGeese: home.hasGeese === true && SNOW_GEESE.some((span) => isIn(span, yearMonth)),
  };
}

export function makeLife({ stage }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });
  const water = makeWaterLife(stage, floor);

  // Somebody on a way over the floor. pieces: the pictures of the walk. long: how many meters each one lasts.
  function drawOnWay(way, meters, { pieces, long, isBack = false, nearer = 0, up = 0 }, now) {
    const { x, foot, side } = way.at(meters);
    const piece = pieces[Math.floor(meters / long) % pieces.length];
    const place = { x, foot: foot + nearer, side: isBack ? -side : side, wade: 0.04, up };
    floor.draw(piece, place, now);
  }

  function drawHome(now, name) {
    const { clock, hour, weather, season } = now;
    const { windows, chimneys } = HOMES[name];
    const { x, foot } = HOME;
    const size = floor.getSize(foot);
    // The headland is one thing in the depth of the picture, and the houses stand on it.
    const far = getDepth(HEADLAND_AWAY) - 0.004;
    const toPicture = (place) => ({ x: x + place.x * size, y: foot - place.y * size });
    stage.add({ piece: name, x, foot, far, size, snow: 0.8 * season.snow });
    if (!weather.isStormy && !season.isWarm) {
      const look = { high: 22, drift: [2, 24], size: [0.02, 0.1], alpha: 0.5 };
      chimneys.forEach((place, seed) =>
        drawSmoke(stage, { ...toPicture(place), far: far - 0.003, seed, ...look }, now),
      );
    }
    if (hour.lamp === 0) {
      return;
    }
    const isLate = clock > 23 || clock < 5.5;
    const light = { color: WARM, far: far - 0.008, alpha: 0.9 * hour.lamp };
    windows.forEach((place, i) => {
      // Late at night only a few people are awake.
      if (!isLate || i % 4 === 0) {
        stage.addGlow({ ...toPicture(place), radius: 3.4, ...light, star: 1.8 });
      }
    });
  }

  function drawReindeer(now) {
    const { time, clock, weather } = now;
    const slot = Math.floor(time / HERD.round);
    if (weather.isStormy || getRandom(slot, 21) > 0.7) {
      return;
    }
    const last = REINDEER.at(-1).gap;
    const seconds = time - (slot + 0.2 * getRandom(slot, 22)) * HERD.round;
    const start = (clock - seconds / 3600 + 24) % 24;
    const way = start > EVENING || start < DAWN ? MEADOW : SLOPE;
    const stops = [{ at: way.pastureAt + last / 2, wait: HERD.wait }];
    const length = way.length + last;
    const lead = getJourney({ length, speed: HERD.speed, stops }, seconds);
    if (lead === null) {
      return;
    }
    REINDEER.forEach(({ gap, nearer }, i) => {
      const meters = lead.meters - gap;
      if (meters < 0 || meters > way.length) {
        return;
      }
      if (lead.stop === -1) {
        const pieces = ["reindeer1", "reindeer2"];
        drawOnWay(way, meters, { pieces, long: 0.5, nearer }, now);
        return;
      }
      const { x, foot } = way.at(meters);
      const looks = getRandom(Math.floor(time / 12 + i * 0.4), i + 23) > 0.72;
      const side = getRandom(Math.floor(time / 160), i + 24) > 0.45 ? 1 : -1;
      const piece = looks ? "reindeer2" : "reindeerGrazes";
      floor.draw(piece, { x, foot: foot + nearer, side, wade: 0.05 }, now);
    });
  }

  // They stand on the headland all day, also in a snow storm.
  function drawMuskOxen(now) {
    const { time } = now;
    MUSK_OXEN.forEach((place, i) => {
      const looks = getRandom(Math.floor(time / 23 + i * 0.4), i + 32) > 0.55;
      const side = getRandom(Math.floor(time / 240), i + 33) > 0.5 ? 1 : -1;
      floor.draw(looks ? "muskOx" : "muskOxGrazes", { ...place, side, wade: 0.06 }, now);
    });
  }

  // They lie beside their breathing holes, and look up every few seconds.
  function drawSeals(now) {
    const { time, season, weather } = now;
    if (season.ice < 0.35 || weather.isStormy) {
      return;
    }
    const day = Math.floor(time / DAY_SECONDS);
    SEALS.forEach((place, i) => {
      if (getRandom(day, i + 41) > 0.7) {
        return;
      }
      const looks = getRandom(Math.floor(time / 8 + i * 0.3), i + 42) > 0.68;
      const side = getRandom(day, i + 43) > 0.5 ? 1 : -1;
      floor.draw(looks ? "sealLooks" : "seal", { ...place, side }, now);
    });
  }

  function drawWalruses(now) {
    if (getRandom(Math.floor(now.time / DAY_SECONDS), 51) > 0.55) {
      return;
    }
    WALRUSES.forEach((place, i) => floor.draw("walrus", { ...place, side: i === 1 ? -1 : 1 }, now));
  }

  // Some stand on their stones, others walk to the water and jump in, and some come back from it.
  function drawAdelies(now) {
    const { time, weather, season } = now;
    for (let i = 0; i < 11; i++) {
      const place = {
        x: COLONY.x - 74 + 15 * i + 6 * getRandom(i, 61),
        foot: COLONY.foot + 7 * (i % 3) + 3 * getRandom(i, 62),
        side: getRandom(Math.floor(time / 17 + i * 0.3), i + 63) > 0.5 ? 1 : -1,
      };
      const calls = getRandom(Math.floor(time / 6 + i * 0.7), i + 64) > 0.9 && !weather.isStormy;
      floor.draw(calls ? "adelieCalls" : "adelie", place, now);
    }
    const { length } = PENGUIN_WAY;
    const longest = length / PENGUIN_SPEED;
    const newest = Math.floor(time / PENGUIN_EVERY);
    for (let slot = newest; slot * PENGUIN_EVERY > time - longest; slot--) {
      if (setsOut(slot)) {
        const walked = (time - slot * PENGUIN_EVERY) * PENGUIN_SPEED;
        const isBack = comesBack(slot);
        const slides = season.snow > SNOW_COVER && getRandom(slot, 67) > 0.7;
        const pieces = slides ? ["adelieSlides"] : ["adelie1", "adelie2"];
        const meters = isBack ? length - walked : walked;
        drawOnWay(PENGUIN_WAY, meters, { pieces, long: 0.16, isBack }, now);
      }
    }
    // The last step is a jump into the water.
    const arrived = Math.floor((time - longest) / PENGUIN_EVERY);
    const jump = (time - longest - arrived * PENGUIN_EVERY) / 0.7;
    if (jump < 1 && setsOut(arrived) && !comesBack(arrived) && season.ice < 0.5) {
      const from = PENGUIN_WAY.at(length);
      const x = from.x + (WATER_EDGE.x - from.x) * jump;
      const up = 20 * jump * (1 - jump);
      floor.draw("adelieSlides", { x, foot: from.foot, up, swim: 0.5 * jump }, now);
    }
  }

  // They stand close together through the long night, and shuffle now and then.
  function drawEmperors(now) {
    const { time } = now;
    for (let i = 0; i < 13; i++) {
      const place = {
        x: EMPERORS.x - 34 + 6.1 * i + 3 * getRandom(i, 71),
        foot: EMPERORS.foot - 4 + 9 * getRandom(i, 72),
        side: getRandom(Math.floor(time / 90 + i * 0.3), i + 73) > 0.5 ? 1 : -1,
      };
      const bows = getNoise(time / 40 + i * 7, 74) > 0.5;
      floor.draw(bows ? "emperorBows" : "emperor", place, now);
    }
  }

  // They hang over the bay on fast wings, and drop to the water for a small fish.
  function drawTerns({ time, hour, weather }) {
    if (hour.night > 0.4 || weather.isStormy) {
      return;
    }
    for (let i = 0; i < 4; i++) {
      const slow = time / 11 + i * 17;
      const getX = (when) => 330 + 640 * (getNoise(when, 81 + i) - 0.5);
      const turn = time / 9 + i * 0.3;
      const dives = getRandom(Math.floor(turn), 85 + i) > 0.72;
      const drop = dives ? Math.sin(Math.PI * clamp((turn % 1) * 2.4)) : 0;
      const y = 104 + 46 * (getNoise(slow * 1.7, 89) - 0.5) + i * 5;
      stage.add({
        piece: Math.floor(time * 6.5 + i * 0.4) % 2 === 0 ? "ternUp" : "ternDown",
        x: getX(slow),
        foot: y + (186 - y) * drop,
        far: getDepth(4.4),
        size: 0.62,
        side: getX(slow + 0.02) > getX(slow) ? 1 : -1,
      });
    }
  }

  function drawSnowGeese({ seconds, seed }) {
    const side = getRandom(seed, 91) > 0.5 ? 1 : -1;
    const way = seconds * 23;
    for (let i = 0; i < 13; i++) {
      const back = Math.ceil(i / 2);
      const along = way - 40 - back * 14;
      stage.add({
        piece: Math.floor(seconds * 3.1 + i * 0.37) % 2 === 0 ? "snowGooseUp" : "snowGooseDown",
        x: side > 0 ? along : 640 - along,
        foot: 58 + 5 * Math.sin(seconds * 0.2) + (i % 2 === 0 ? 5 : -3.2) * back,
        far: getDepth(16),
        size: 0.4,
        side,
      });
    }
  }

  // Somebody who crosses the picture on a way, from one side or the other.
  function cross(way, { seconds, seed }, { pieces, speed, long, hop = 0 }, now) {
    const walked = seconds * speed;
    if (walked > way.length) {
      return;
    }
    const isBack = getRandom(seed, 131) > 0.5;
    const meters = isBack ? way.length - walked : walked;
    const up = hop * Math.abs(Math.sin(meters * 4));
    drawOnWay(way, meters, { pieces, long, isBack, up }, now);
  }

  // light: where its lamp is, in units of the sprite from the middle of its foot.
  function drawVehicle(event, { pieces, speed, long, light }, now) {
    const { length } = RIDE_WAY;
    const way = event.seconds * speed;
    if (way > length) {
      return;
    }
    const isBack = getRandom(event.seed, 131) > 0.5;
    const { x, foot, side } = RIDE_WAY.at(isBack ? length - way : way);
    const goes = isBack ? -side : side;
    const trail = { x: x - goes * 20, foot, side: goes, seconds: event.seconds, dry: 1, brown: 0 };
    drawTrail(stage, floor, { ...trail, amount: 0.12 * speed }, now);
    cross(RIDE_WAY, event, { pieces, speed, long }, now);
    if (light !== undefined && now.hour.lamp > 0) {
      const size = floor.getSize(foot);
      const at = { x: x + goes * light.x * size, y: foot - light.y * size };
      const look = { color: WARM, far: floor.getFar(foot) - 0.004, alpha: 0.9 * now.hour.lamp };
      stage.addGlow({ ...at, radius: 17, ...look, star: 2 });
    }
  }

  // It stops, smells the air for a seal, and goes on over the ice until the headland hides it.
  function drawBear({ seconds }, now) {
    const { length } = BEAR_WAY;
    const stops = [0.3, 0.62].map((share) => ({ at: length * share, wait: 9 }));
    const at = getJourney({ length, speed: 1.6, stops }, seconds);
    if (at === null) {
      return;
    }
    if (at.stop === -1) {
      drawOnWay(BEAR_WAY, at.meters, { pieces: ["bear1", "bear2"], long: 0.8 }, now);
      return;
    }
    const { x, foot, side } = BEAR_WAY.at(at.meters);
    floor.draw("bearSmells", { x, foot, side }, now);
  }

  // A scientist comes out with the balloon, holds it up, lets it go and walks home. Every station does it twice a day, at the
  // same hour.
  function drawBalloon(now) {
    const hour = BALLOON_HOURS.find((start) => now.clock >= start && now.clock < start + 0.05);
    const { isStormy, wind } = now.weather;
    if (hour === undefined || isStormy) {
      return;
    }
    const seconds = (now.clock - hour) * 3600;
    const { length } = BALLOON_WAY;
    const walk = { pieces: ["scientist1", "scientist2"], long: 0.62 };
    const speed = 1.15;
    const there = length / speed;
    const free = there + 9;
    const home = free + 5;
    const end = BALLOON_WAY.at(length);
    const size = floor.getSize(end.foot);
    const sway = 5 * now.getWind(end.x) * Math.sin(seconds * 1.7);
    if (seconds < there) {
      const { x, foot, far } = BALLOON_WAY.at(seconds * speed);
      drawOnWay(BALLOON_WAY, seconds * speed, walk, now);
      const held = { x: x + 11 * size, foot: foot - 34 * size, lean: sway - 10 * size };
      stage.add({ piece: "balloon", ...held, far: far - 0.003, size });
      return;
    }
    const back = length - (seconds - home) * speed;
    if (seconds < home) {
      floor.draw("scientistHolds", { x: end.x, foot: end.foot }, now);
    } else if (back > 0) {
      drawOnWay(BALLOON_WAY, back, { ...walk, isBack: true }, now);
    }
    // It climbs faster and faster, and the wind takes it along.
    const flown = Math.max(0, seconds - free);
    stage.add({
      piece: "balloon",
      x: end.x + 5 * size + flown * (1.5 + 9 * wind),
      foot: end.foot - 62 * size - 3.4 * flown ** 1.25,
      far: end.far - 0.003,
      size: size / (1 + 0.03 * flown),
      lean: sway * (1 - clamp(flown)),
    });
  }

  function drawPlane({ seconds, seed }, { hour }) {
    const side = getRandom(seed, 151) > 0.5 ? 1 : -1;
    const way = seconds * 34;
    if (way > 780) {
      return;
    }
    const x = side > 0 ? way - 60 : 700 - way;
    const foot = 74 + 24 * getRandom(seed, 152) - 0.03 * way;
    stage.add({ piece: "plane", x, foot, far: getDepth(17), size: 0.34, side });
    if (hour.night > 0.2 && seconds % 1.4 < 0.16) {
      const red = { color: [1, 0.25, 0.2], far: getDepth(16.5), alpha: 1, star: 2 };
      stage.addGlow({ x, y: foot - 22, radius: 7, ...red });
    }
  }

  const walkers = {
    woman: { pieces: ["woman1", "woman2"], speed: 1.2, long: 0.62 },
    fisher: { pieces: ["fisher1", "fisher2"], speed: 1.05, long: 0.62 },
    boy: { pieces: ["boy1", "boy2"], speed: 0.95, long: 0.45 },
    scientist: { pieces: ["scientist1", "scientist2"], speed: 1.2, long: 0.62 },
  };
  const vehicles = {
    snowmobile: { pieces: ["snowmobile"], speed: 8, long: 1, light: { x: 34, y: 27 } },
    sled: { pieces: ["sled1", "sled2"], speed: 3.6, long: 0.9 },
    vehicle: { pieces: ["snowVehicle"], speed: 2.4, long: 1, light: { x: 55, y: 88 } },
  };

  // Gives the wake of the boat, or null.
  function drawEvents(now, home) {
    let wake = null;
    const fox = {
      pieces: [now.season.snow > 0.3 ? "whiteFox" : "brownFox"],
      speed: 2.1,
      long: 1,
      hop: 0.7,
    };
    const draws = {
      plane: (event) => drawPlane(event, now),
      whale: (event) => water.drawWhale(event, now, home.whale),
      orcas: (event) => water.drawOrcas(event),
      geese: (event) => drawSnowGeese(event),
      fox: (event) => cross(FOX_WAY, event, fox, now),
      bear: (event) => drawBear(event, now),
      boat: (event) => (wake = water.drawBoat(event, now) ?? wake),
    };
    for (const event of getMoments(MOMENTS, now.time, getState(now, home))) {
      if (event.id in walkers) {
        const way = event.id === "scientist" ? STATION_WAY : SHORE_WAY;
        cross(way, event, walkers[event.id], now);
      } else if (event.id in vehicles) {
        drawVehicle(event, vehicles[event.id], now);
      } else {
        draws[event.id](event);
      }
    }
    return wake;
  }

  function drawArctic(now, home) {
    const { yearMonth, season, time } = now;
    const hasMuskOxen = home.hasMuskOxen && getRandom(Math.floor(time / DAY_SECONDS), 31) < 0.6;
    if (hasMuskOxen) {
      drawMuskOxen(now);
    } else {
      drawReindeer(now);
    }
    if (isIn(TERNS, yearMonth)) {
      drawTerns(now);
    }
    if (home.hasWalruses && isIn(WALRUS_SUMMER, yearMonth)) {
      drawWalruses(now);
    }
    // On some days a fox sleeps in the snow.
    if (season.snow > 0.8 && getRandom(Math.floor(time / DAY_SECONDS), 171) > 0.6) {
      floor.draw("whiteFoxSleeps", { ...FOX_BED, wade: 0.12 }, now);
    }
  }

  function drawSouth(now) {
    const { yearMonth, season, place, hour } = now;
    if (isIn(ADELIES, yearMonth) && place.latitude < ANTARCTICA_BELOW) {
      drawAdelies(now);
    }
    // Emperors breed far in the south, on ice that holds to the land.
    if (isIn(EMPEROR_WINTER, yearMonth) && season.ice > FIRM_ICE && place.latitude < -65.5) {
      drawEmperors(now);
    }
    if (isIn(SKUAS, yearMonth) && hour.night < 0.5) {
      const pieces = ["skua", "skuaFlies", "skuaFlies"];
      drawPercher(stage, { perches: SKUA_PERCHES, pieces, round: 47, speed: 85 }, now);
    }
  }

  function draw(now) {
    const { time, season, weather, yearMonth, aurora = 0, getWind } = now;
    const home = getHome(now);
    const { isSouth = false, isIceCap = false, isInland = false } = home;
    drawClouds(stage, CLOUDS, now);
    water.drawCoast(now, home.coast);
    water.drawBergs(now, home.bergs);
    if (isInland) {
      water.drawFarShore(now);
    }
    drawHome(now, home.home);
    if (!isSouth) {
      drawArctic(now, home);
    } else if (!isIceCap) {
      drawSouth(now);
    }
    if (!isIceCap && !isInland) {
      drawSeals(now);
    }
    if (isSouth) {
      drawBalloon(now);
    }
    drawBlowingSnow(stage, floor, { top: 190, bottom: 350 }, now);
    const wake = drawEvents(now, home);
    const quiet = [0, 0, 0, 0];
    const open = 1 - season.ice;
    const beat = 0.5 + 0.5 * Math.sin(time * 0.8);
    return {
      values: {
        uBoats: [wake?.boat ?? quiet, quiet, quiet],
        uTrails: [wake?.length ?? 0, 0, 0],
        // Loose floes go with the current. A firm field stands still.
        uDriftIce: [(time % DAY_SECONDS) * 0.004 * (season.ice > FIRM_ICE ? 0 : 1), 0, season.snow],
        uBarren: now.place.latitude < ANTARCTICA_BELOW ? 1 : 0,
        uBloom: isSouth ? 0 : step(yearMonth, 5, 5.7) * (1 - step(yearMonth, 7.8, 8.7)),
        uGreenShine: aurora,
        uMirrorOnWater: true,
      },
      sounds: {
        isSilentNight: true,
        // Small waves on the stones, until the bay is ice.
        water: {
          volume: 0.07 * open * (0.4 + 0.6 * beat) * (0.7 + getWind(200)),
          hertz: 420 + 260 * beat,
          deep: 0.03 * open,
        },
        leaves: 0.25 + 0.3 * weather.wind,
      },
    };
  }

  return { draw };
}
