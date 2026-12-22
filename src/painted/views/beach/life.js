// What lives at the beach: the big wave and who rides it, walkers and a couple at the edge of the water, a girl with a
// kite, sandpipers that run from the waves, gulls, a sail and a dog.

import { getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawBigWave } from "../../whole/big-wave.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth, getFloorAway, toFloor, toPicture } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { MODE } from "../../whole/kinds.js";
import { getWash, getWaterEdge } from "../../whole/shaders/surf.js";
import { getCrowd, makeFloorWay, makeStrolls } from "../../whole/strolls.js";
import { makeWalkers } from "../../whole/walkers.js";

const HORIZON = 207.5;
// How high we stand over the sand, in meters.
const EYE = 2.4;

const DAY_SECONDS = 24 * 3600;
// The big wave stands on the row of foam that comes in with it: how that row lies at the left edge (see big-wave.js).
const WAVE_WAY = { reach: 205, horizon: HORIZON, tilt: -0.055 };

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

const ROUTES = [
  // From the right, down to the water. They look at the sea, and go back.
  {
    ...makeFloorWay(
      [
        { x: 700, foot: 292 },
        { x: 486, foot: 287 },
        { x: 700, foot: 280 },
      ],
      HORIZON,
      EYE,
    ),
    parties: ["woman", "olderCouple", "dad", "family"],
    stops: [{ at: 6, wait: [40, 80], side: -1 }],
    share: 0.8,
    isOneWay: true,
  },
  // Along the water, from the headland to us, or the other way.
  {
    ...makeFloorWay(
      [
        { x: 700, foot: 312 },
        { x: 588, foot: 262 },
        { x: 524, foot: 236 },
        { x: 492, foot: 224 },
        { x: 452, foot: 217 },
      ],
      HORIZON,
      EYE,
    ),
    parties: ["dogWalkers", "dogMan", "boy", "olderCouple"],
    share: 0.9,
  },
];

// Where the painted couple stands and looks at the sea, and where the girl flies her kite: x and the row of the feet.
const COUPLE = { x: 536, foot: 293 };
const GIRL = { x: 520, foot: 262 };
// They come this often, in seconds, walk in from the right edge, and go back the same way.
const COUPLE_VISIT = { round: 760, way: 5.2, stay: [240, 520], share: 0.85 };
const GIRL_VISIT = { round: 610, way: 8.2, stay: [150, 330], share: 0.75 };
const WALK_SPEED = 1;
const KITE_SIZE = 0.62;
const STRING = [0.96, 0.95, 0.9];

// The water line between 2 points of the near bay: the sandpipers live there.
const WATER_LINE = [
  { x: 368, foot: 280 },
  { x: 340, foot: 292 },
  { x: 305, foot: 306 },
  { x: 271, foot: 322 },
];
const PIPERS = 6;
const DOG = { from: 700, to: 410, foot: 297 };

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

// Where somebody is who comes for a visit: { seconds (since the start), isThere, meters (left to the place) }, or null.
function getVisit({ round, way, stay, share }, { time, clock, weather }, seed) {
  const number = Math.floor(time / round);
  const isWet = weather.rain > 0.25 || weather.snow > 0.3 || weather.isStormy;
  if (isWet || getRandom(number, seed) > getCrowd(clock) * share) {
    return null;
  }
  const seconds = time - number * round;
  const long = stay[0] + (stay[1] - stay[0]) * getRandom(number, seed + 1);
  const walk = way / WALK_SPEED;
  if (seconds < walk) {
    return { seconds, number, isThere: false, meters: way - seconds * WALK_SPEED, side: -1 };
  }
  if (seconds < walk + long) {
    return { seconds: seconds - walk, number, isThere: true, left: walk + long - seconds };
  }
  const back = (seconds - walk - long) * WALK_SPEED;
  return back > way ? null : { seconds, number, isThere: false, meters: back, side: 1 };
}

export function makeLife({ stage, art, screen }) {
  const strolls = makeStrolls(ROUTES);
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });
  const drawGulls = makeGulls(stage, {
    count: 4,
    perches: PERCHES,
    sky: { top: 44, bottom: 176, far: getDepth(3), size: 0.8 },
  });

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

  function drawStrollers(now) {
    const { time, clock, season, weather } = now;
    const isWet = weather.rain > 0.3 || weather.isStormy;
    for (const actor of strolls.getActors({ time, clock, isCold: !season.isWarm, isWet })) {
      walkers.draw(actor, getGround(now, actor));
      if (actor.owner) {
        walkers.drawLeash(actor.owner, actor);
      }
    }
  }

  // Somebody on the way to a place or back, from the side.
  function drawComing(name, place, visit, gap, now) {
    const adult = getAdult(place.foot);
    const actor = {
      name,
      pose: "walk",
      x: place.x + (visit.meters + gap) * (adult / 1.74),
      foot: place.foot,
      far: getFar(place.foot),
      adult,
      side: visit.side,
      meters: visit.seconds * WALK_SPEED,
      isCold: !now.season.isWarm,
    };
    walkers.draw(actor, getGround(now, actor));
    return actor;
  }

  function drawCouple(now) {
    const visit = getVisit(COUPLE_VISIT, now, 71);
    if (visit === null) {
      return;
    }
    const size = getAdult(COUPLE.foot) / 60;
    if (visit.isThere) {
      const isPointing = getRandom(Math.floor(visit.seconds / 9), visit.number) > 0.78;
      const warm = isPointing ? "couplePoints" : "couple";
      drawPainted(now.season.isWarm ? warm : "coupleCold", COUPLE, size, now);
      return;
    }
    drawComing("beachMan", { ...COUPLE, x: COUPLE.x + 11 }, visit, 0, now);
    const { x, foot, far, adult, side } = drawComing(
      "beachWoman",
      { ...COUPLE, x: COUPLE.x - 11 },
      visit,
      0,
      now,
    );
    const top = foot - adult * 0.8;
    stage.add({
      piece: "hat",
      x: x - side * adult * 0.02,
      foot: top,
      far: far - 0.004,
      size,
      side,
    });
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
  function drawGirl(now) {
    const { time, getWind, season } = now;
    // Not between palms: their leaves would catch the string.
    const canFly = season.isWarm && now.trees !== "palms";
    const visit = canFly ? getVisit(GIRL_VISIT, now, 81) : null;
    if (visit === null) {
      return;
    }
    const size = getAdult(GIRL.foot) / 60;
    if (!visit.isThere) {
      const girl = drawComing("kiteGirl", GIRL, visit, 0, now);
      stage.add({
        piece: "kite1",
        x: girl.x - 5 * visit.side,
        foot: GIRL.foot - 3,
        far: girl.far - 0.004,
        size: 0.34,
        turn: 0.5,
      });
      return;
    }
    const wind = getWind(GIRL.x);
    const pull = getNoise(time / 5, 3) > 0.5;
    drawPainted(pull ? "girl2" : "girl1", { ...GIRL, side: -1 }, size, now);
    const up = step(visit.seconds, 1, 16) * step(visit.left, 1, 12);
    const hand = pull
      ? { x: GIRL.x + 15.5 * size, y: GIRL.foot - 51 * size }
      : { x: GIRL.x + 12.5 * size, y: GIRL.foot - 43 * size };
    const dance = { x: getNoise(time / 3.1, 6) - 0.5, y: getNoise(time / 2.3, 9) - 0.5 };
    const kite = {
      x: hand.x + (26 + 48 * Math.min(1, wind * 1.4) + 34 * dance.x) * up + 4,
      y: hand.y - (118 + 22 * dance.y - 26 * Math.max(0, 0.3 - wind)) * up - 4,
    };
    const far = getFar(GIRL.foot) - 0.01;
    drawString(hand, kite, far, up);
    const beat = Math.floor(time * 2.6) % 2;
    const lean = 0.35 + 0.5 * dance.x;
    // The string holds it in the middle of its cross, over the end of its tail.
    const cross = 33 * KITE_SIZE;
    stage.add({
      piece: beat ? "kite2" : "kite1",
      x: kite.x - Math.sin(lean) * cross,
      foot: kite.y + Math.cos(lean) * cross,
      far,
      size: KITE_SIZE,
      turn: lean,
    });
  }

  // It hangs in a bow, more when the wind is weak.
  function drawString(from, to, far, up) {
    const steps = 10;
    const at = (i) => {
      const t = i / steps;
      return {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t + 16 * up * t * (1 - t),
      };
    };
    for (let i = 0; i < steps; i++) {
      stage.addLine(at(i), at(i + 1), { width: 0.42, color: STRING, far, alpha: 0.8 });
    }
  }

  // Sandpipers follow each wave down, pick in the wet sand, and run from the next one.
  function drawPipers({ time, hour, weather, season }) {
    if (hour.night > 0.5 || weather.isStormy) {
      return;
    }
    const swell = getSwell(weather);
    const day = time % DAY_SECONDS;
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

  // A dog with a ball runs along the water and back.
  function drawDog({ seconds }, now) {
    const run = 5;
    const isBack = seconds > run;
    const share = isBack ? 2 - seconds / run : seconds / run;
    if (share < 0) {
      return;
    }
    const jump = Math.abs(Math.sin(seconds * 8.5));
    const foot = DOG.foot;
    drawPainted(
      "dogRuns",
      { x: DOG.from + (DOG.to - DOG.from) * share, foot: foot - 2.5 * jump, side: isBack ? -1 : 1 },
      getAdult(foot) / 60,
      now,
    );
  }

  const moments = [
    { id: "dog", slots: 1, weight: ({ night, isRough }) => (night > 0.3 || isRough ? 0 : 1) },
  ];

  function draw(now) {
    const { time, hour, weather, season } = now;
    const isRough = weather.rain > 0.3 || weather.snow > 0.3 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawSail(now);
    // Only in summer and by day somebody is out there on a board.
    const hasSurfer = season.isWarm && hour.night < 0.1 && !weather.isStormy;
    const bigWave = drawBigWave(stage, { ...WAVE_WAY, hasSurfer }, now);
    drawGulls(now);
    drawPipers(now);
    if (now.trees === "palms") {
      drawPalms(now);
    }
    drawStrollers(now);
    drawGirl(now);
    drawCouple(now);
    for (const event of getMoments(moments, time, { night: hour.night, isRough })) {
      drawDog(event, now);
    }
    const wash = getWash(time % DAY_SECONDS);
    const water = { volume: 0.05 + 0.3 * wash, hertz: 420 + 900 * wash, deep: 0.08 + 0.3 * wash };
    return {
      values: { uSwell: getSwell(weather), uBigWave: bigWave },
      sounds: { water, leaves: 0.25 },
    };
  }

  return { draw };
}

// How high the sea goes: about 1 on a calm day, and 2 in a storm.
function getSwell(weather) {
  return 0.6 + 0.7 * weather.wind;
}
