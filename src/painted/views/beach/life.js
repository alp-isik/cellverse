// What lives at the beach: the big wave and who rides it, the visitors with their dog and their kite (see visits.js), sandpipers
// that run from the waves, gulls and a sail.

import { DAY_SECONDS, getNoise, getRandom, step } from "../../engine/math.js";
import { drawBigWave } from "../../whole/big-wave.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway, toFloor, toPicture } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawKite } from "../../whole/kite.js";
import { MODE } from "../../whole/kinds.js";
import { OPEN_OCEAN, getWash, getWaterEdge, getWaveTime } from "../../whole/shaders/surf.js";
import { makePuppets } from "../../puppets/puppets.js";
import { EYE, HORIZON, getShore } from "./places.js";
import { makeBeachVisitors } from "./visits.js";

// The big wave stands on the row of foam that comes in with it: how that row lies at the left edge (see big-wave.js).
const WAVE_WAY = { reach: 205, horizon: HORIZON, tilt: -0.055 };

const NO_WAVE = [-1, 0];

const CLOUDS = [
  { piece: "cloudSoft", x: 260, y: 116, size: 1.2, speed: 0.5, from: 0 },
  { piece: "cloudTiny", x: 560, y: 134, size: 1, speed: 0.42, from: 0 },
  { piece: "cloudTower", x: 830, y: 118, size: 0.95, speed: 0.55, from: 0 },
  { piece: "streakLong", x: 90, y: 60, size: 1.1, speed: 0.8, from: 0.15 },
  { piece: "cloudRagged", x: 1040, y: 96, size: 1.1, speed: 0.6, from: 0.3 },
  { piece: "streakMiddle", x: 520, y: 38, size: 1.3, speed: 0.9, from: 0.3 },
  { piece: "cloudSoft", x: 700, y: 158, size: 1, speed: 0.4, from: 0.4 },
  { piece: "cloudTower", x: 380, y: 74, size: 1.15, speed: 0.7, from: 0.5 },
  { piece: "cloudRagged", x: 40, y: 148, size: 1.2, speed: 0.5, from: 0.55 },
  { piece: "cloudTower", x: 980, y: 156, size: 0.8, speed: 0.45, from: 0.6 },
];

const KITE_SIZE = 0.62;
// A wind that a kite needs, and one that breaks its string.
const KITE_WIND = [0.35, 1.5];

// The water line between 2 points of the near bay: the sandpipers live there.
const WATER_LINE = [
  { x: 368, foot: 280 },
  { x: 340, foot: 292 },
  { x: 305, foot: 306 },
  { x: 271, foot: 322 },
];
const PIPERS = 6;

// The palms of a warm coast, and the plants under them, from far to near. shadow: how much of one falls on the sand.
// before: the row of the flat sand before a dune that they stand on.
const PALMS = [
  { piece: "palmsFar", x: 440, foot: 215, before: 219, size: 0.6, shadow: 0 },
  { piece: "palmsFar", x: 508, foot: 222, before: 226, size: 1.05, shadow: 0, side: -1 },
  { piece: "palm", x: 527, foot: 229, size: 0.95, shadow: 0.7 },
  { piece: "palmPair", x: 566, foot: 236, size: 1.12, shadow: 0.8 },
  { piece: "seaGrape", x: 548, foot: 238, size: 0.42, shadow: 0 },
  { piece: "palmNear", x: 628, foot: 262, size: 0.98, shadow: 1 },
  { piece: "seaGrape", x: 640, foot: 266, size: 0.8, shadow: 0, side: -1 },
  { piece: "lily", x: 612, foot: 265, size: 0.55, shadow: 0 },
];

const PERCHES = [
  { x: 288.5, y: 203.5, far: getDepth(26), size: 0.34 },
  { x: 279, y: 206.5, far: getDepth(26), size: 0.3 },
  { x: 604, y: 286, far: getDepth(getFloorAway(286, HORIZON)), size: 3 },
  { x: 575, y: 240, far: getDepth(getFloorAway(240, HORIZON)), size: 1.25 },
  { x: 500, y: 232, far: getDepth(getFloorAway(232, HORIZON)), size: 0.95 },
];

const getAdult = (foot) => (1.74 / EYE) * (foot - HORIZON);
const getFar = (foot) => getDepth(getFloorAway(foot, HORIZON));

// The waves never reach the sand on the right of this line, from (510, 244) to (640, 340). In winter snow lies there.
const isOnDrySand = (x, foot) => x > 510 + (foot - 244) * 1.354;

export function makeLife({ stage, art, screen }) {
  const puppets = makePuppets({ stage, art, screen, horizon: HORIZON, eye: EYE });
  const visitors = makeBeachVisitors();
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 4,
      perches: PERCHES,
      sky: { top: 44, bottom: 176, far: getDepth(3), size: 0.8 },
    },
  );

  // The wet sand gives everybody a mirror image, and the sun a shadow. Snow has no mirror image.
  const getGround = ({ hour, sun, season }, { x, foot }) => ({
    mirror: season.snow > 0.1 && isOnDrySand(x, foot) ? 0 : 0.42,
    shadow: 0.34 * hour.shadow,
    lean: (x - sun.x) * 0.1,
  });

  // A painted figure that stands on the sand. size 1 is an adult of 60 units.
  function drawPainted(piece, { x, foot, side = 1 }, size, now) {
    const { mirror, shadow, lean } = getGround(now, { x, foot });
    const { units } = stage.pieces[piece];
    const far = getFar(foot);
    const lying = (reach) => ({ far: getFar(foot + reach), order: far });
    const look = { piece, x, foot, size, side };
    if (mirror > 0) {
      stage.add({ ...look, ...lying(units * size), mode: MODE.mirror, alpha: mirror, stretch: -1 });
    }
    if (shadow > 0) {
      const shape = { mode: MODE.shadow, alpha: shadow, stretch: -0.24, lean };
      stage.add({ ...look, ...lying(units * size * 0.24), ...shape });
    }
    stage.add({ ...look, far });
  }

  function drawVisitors(now) {
    const { time, clock, season, weather } = now;
    const canFly =
      now.trees !== "palms" && weather.wind > KITE_WIND[0] && weather.wind < KITE_WIND[1];
    const isCold = !season.isWarm;
    const state = { clock, weather, isCold, canFly };
    const swell = getSwell(weather, now.openSea);
    const day = getWaveTime(time % DAY_SECONDS, now.openSea);
    // The thin water of a wave runs over their feet.
    const getSwim = ({ x, foot }) => {
      const deep = getShore(x, foot) - getWaterEdge(day, toFloor(x, foot, HORIZON), swell);
      return deep > 0 ? Math.min(0.07, 0.012 + 0.03 * deep) : 0;
    };
    for (const visitor of visitors.getAll(time, state, now.shows)) {
      const ground = { ...getGround(now, visitor), swim: getSwim(visitor) };
      const wind = now.getWind(visitor.x);
      if (visitor.kind) {
        const nose = puppets.drawAnimal(visitor, ground, wind).nose;
        drawBall(visitor.balls, visitor.time, puppets.toPicture(nose, visitor), visitor.foot);
      } else if (visitor.name) {
        const spots = puppets.drawPerson({ isCold, isBarefoot: !isCold, ...visitor }, ground, wind);
        if (visitor.act === "kite") {
          drawOwnKite(visitor, puppets.toPicture(spots.hands.near, visitor), now);
        }
      } else {
        drawBall(visitor.balls, visitor.time, null, visitor.foot, visitor);
      }
    }
  }

  // The ball flies in a bow, jumps twice and rolls. Then the dog has it in its mouth.
  function drawBall(balls, seconds, mouth, foot, hand = null) {
    for (const { from, lands, taken, back, goal } of balls) {
      if (mouth !== null) {
        if (seconds > taken && seconds < back) {
          putBall({ x: mouth.x, foot, up: foot - mouth.y - 2 });
        }
        continue;
      }
      if (seconds < from || seconds > taken) {
        continue;
      }
      const share = Math.min(1, (seconds - from) / (lands - from));
      const [a, b] = [hand, goal].map((place) => toFloor(place.x, place.foot, HORIZON));
      const at = (t) =>
        toPicture(
          { across: a.across + (b.across - a.across) * t, away: a.away + (b.away - a.away) * t },
          HORIZON,
        );
      const after = Math.max(0, seconds - lands);
      const rolls = 0.06 * (1 - Math.exp(-2.4 * after));
      const { x, row } = at(0.94 * share + rolls);
      const meter = puppets.getMeter(row);
      const high = 1.3 * (1 - share) + 6 * share * (1 - share);
      const jumps = after > 0 ? 0.35 * Math.abs(Math.sin(after * 6.5)) * Math.exp(-2.6 * after) : 0;
      putBall({ x, foot: row, up: (high + jumps) * meter });
    }
  }

  function putBall({ x, foot, up }) {
    puppets.drawThing(
      "ball",
      { x, foot, up, size: 0.34, nearer: 0.003 },
      { shadow: up < 3 ? 0.3 : 0 },
    );
  }

  function drawPalms({ hour, sun }) {
    for (const { piece, x, foot, before = foot, size, shadow, side = 1 } of PALMS) {
      const far = getFar(before);
      const look = { piece, x, foot, size, side };
      if (shadow > 0 && hour.shadow > 0) {
        const reach = 0.2 * stage.pieces[piece].units * size;
        stage.add({
          ...look,
          far: getFar(foot + reach),
          order: far,
          mode: MODE.shadow,
          alpha: 0.3 * shadow * hour.shadow,
          stretch: -0.2,
          lean: (x - sun.x) * 0.22,
        });
      }
      stage.add({ ...look, far, mode: MODE.sway });
    }
  }

  // The kite climbs on its string, dances in the real wind, and comes down before she goes home.
  function drawOwnKite({ foot, seconds, left }, hand, now) {
    const up = step(seconds, 1, 16) * step(left, 1, 12);
    const look = { size: KITE_SIZE, pieces: ["kite1", "kite2"], cross: 33 };
    drawKite(stage, { hand, far: getFar(foot) - 0.01, up, ...look }, now);
  }

  // Sandpipers follow each wave down, pick in the wet sand, and run from the next one.
  function drawPipers({ time, hour, weather, season, openSea }) {
    if (hour.night > 0.5 || weather.isStormy) {
      return;
    }
    const swell = getSwell(weather, openSea);
    const day = getWaveTime(time % DAY_SECONDS, openSea);
    for (let i = 0; i < PIPERS; i++) {
      // The flock wanders along the water line.
      const along = 0.08 + 0.7 * getNoise(time / 40, 2) + 0.22 * getRandom(i, 1);
      const at = Math.min(0.999, along) * (WATER_LINE.length - 1);
      const [a, b] = [WATER_LINE[Math.floor(at)], WATER_LINE[Math.floor(at) + 1]];
      const t = at - Math.floor(at);
      const line = toFloor(a.x + (b.x - a.x) * t, a.foot + (b.foot - a.foot) * t, HORIZON);
      // They see the wave come, some of them earlier than others.
      const early = 0.2 + 0.4 * getRandom(i, 2);
      const more = 0.16 + 0.3 * getRandom(i, 3);
      // To the right is up the sand, but at a slant: a step brings a bird only 0.6 of it away from the water. The edge
      // has bays, so it is measured where the bird is: each round comes closer to that.
      const getPlace = (when) => {
        let up = 0;
        for (let round = 0; round < 5; round++) {
          const here = { across: line.across + 0.98 * up, away: line.away - 0.05 * up };
          up = (more - Math.min(0, getWaterEdge(when, here, swell))) / 0.6;
        }
        return { up, across: line.across + 0.98 * up, away: line.away - 0.05 * up };
      };
      const floor = getPlace(day + early);
      const move = floor.up - getPlace(day + early + 0.15).up;
      const place = toPicture(floor, HORIZON);
      const isRunning = Math.abs(move) > 0.012;
      const beat = Math.floor(time * 9 + i * 1.7) % 2;
      const isPecking = getRandom(Math.floor(time * 1.4 + i * 3), i) > 0.55;
      const still = isPecking ? "piperPecks" : "piper1";
      const size = getAdult(place.row) / 60;
      const spot = {
        x: place.x,
        foot: place.row,
        side: isRunning ? (move < 0 ? 1 : -1) : i % 2 ? 1 : -1,
      };
      drawPainted(isRunning ? (beat ? "piper2" : "piper3") : still, spot, size, {
        hour,
        season,
        sun: { x: 0 },
      });
    }
  }

  // A sail far out goes along the horizon.
  function drawSail({ time, hour, weather }) {
    if (weather.isStormy || hour.night > 0.6) {
      return;
    }
    const x = ((time * 0.9) % 1500) - 60;
    stage.add({
      piece: "sail",
      x,
      foot: 213 + 0.25 * Math.sin(time * 1.2),
      far: getFar(213) - 0.01,
      size: 0.8,
      turn: 0.03 * Math.sin(time * 0.9),
    });
  }

  function draw(now) {
    const { time, hour, weather, season, openSea } = now;
    drawClouds(stage, CLOUDS, now);
    drawSail(now);
    // The big wave comes from an ocean. Only in summer and by day somebody is out there on a board.
    const hasSurfer = now.shows("surfer") && season.isWarm && hour.night < 0.1 && !weather.isStormy;
    const bigWave =
      openSea >= OPEN_OCEAN ? drawBigWave(stage, { ...WAVE_WAY, hasSurfer }, now) : NO_WAVE;
    drawGulls(now);
    if (now.shows("pipers")) {
      drawPipers(now);
    }
    if (now.trees === "palms") {
      drawPalms(now);
    }
    drawVisitors(now);
    const waveTime = getWaveTime(time % DAY_SECONDS, openSea);
    const wash = getWash(waveTime) * (0.25 + 0.75 * getSeaShare(openSea));
    const water = { volume: 0.05 + 0.3 * wash, hertz: 420 + 900 * wash, deep: 0.08 + 0.3 * wash };
    return {
      values: { uSwell: getSwell(weather, openSea), uWaveTime: waveTime, uBigWave: bigWave },
      sounds: { water, leaves: 0.25 },
    };
  }

  return { draw };
}

// A fjord has a small part of the waves of an ocean.
const getSeaShare = (openSea) => 0.1 + 0.9 * Math.min(1, openSea / OPEN_OCEAN);

// How high the sea goes: on an open coast about 1 on a calm day, and 2 in a storm.
function getSwell(weather, openSea) {
  return (0.6 + 0.7 * weather.wind) * getSeaShare(openSea);
}
