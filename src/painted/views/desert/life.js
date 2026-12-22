// What lives at the oasis: camels that come to drink, a gardener, children with a ball, a family at tea, somebody who climbs
// the big dune, a sandboard, a pickup truck, a donkey, doves, sandgrouse in the morning, a fennec at night, and the wind
// that takes the sand off the crest. America and Australia have other animals. It follows from the clock and the time of
// the year alone.

import { DAY_SECONDS, clamp, getLightness, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { isIn } from "../../whole/calendar.js";
import { drawCircling } from "../../whole/circling.js";
import { drawClouds } from "../../whole/clouds.js";
import { drawDustDevil, drawTrail } from "../../whole/dust.js";
import { getDepth } from "../../whole/floor.js";
import { getJourney } from "../../whole/journey.js";
import { MODE } from "../../whole/kinds.js";
import { drawSmoke } from "../../whole/smoke.js";
import { makeStanding } from "../../whole/standing.js";
import { makeStrolls } from "../../whole/strolls.js";
import { drawSwallows } from "../../whole/swallows.js";
import { makeWalkers } from "../../whole/walkers.js";
import {
  BASKET_WAY,
  BED_WAY,
  CARAVAN_WAY,
  CREST_LENGTH,
  DATES,
  DRINK_AT,
  EYE,
  HORIZON,
  NIGHT_WAY,
  RIDGE,
  STROLL_WAY,
  YARD_WAY,
  getCrestPlace,
  getDuneAway,
  getDuneMeter,
} from "./places.js";
import { LAMP_LIGHT } from "../../whole/stage.js";

const ROPE = [0.62, 0.48, 0.32];

const CLOUDS = [
  { piece: "cloudTiny", x: 640, y: 46, size: 0.9, speed: 0.4, from: 0 },
  { piece: "streakLong", x: 250, y: 30, size: 0.9, speed: 0.7, from: 0 },
  { piece: "cloudSoft", x: 420, y: 74, size: 0.9, speed: 0.4, from: 0.15 },
  { piece: "streakMiddle", x: 860, y: 22, size: 1.1, speed: 0.8, from: 0.15 },
  { piece: "cloudTower", x: 850, y: 104, size: 0.7, speed: 0.45, from: 0.3 },
  { piece: "cloudRagged", x: 1010, y: 66, size: 0.9, speed: 0.5, from: 0.3 },
  { piece: "cloudLow", x: 330, y: 112, size: 0.8, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 620, y: 60, size: 1, speed: 0.6, from: 0.5 },
];

// When each of them is there, in months (see calendar.js). Birds of passage come in spring and in autumn.
const PASSAGES = [
  [2, 4.8],
  [8.2, 10.6],
];
const GREEN_DATES = [5, 8];
const RIPE_DATES = [8, 11];
const HOT = [4.3, 9.7];

// Who is at home in which desert. The people of the villages, and the camels with their herder, are those of Africa and
// Asia.
const LANDS = {
  america: { night: "coyote", day: "roadrunner", hasVillage: false },
  australia: { night: null, day: null, hasVillage: false },
  oldWorld: { night: "fennec", day: null, hasVillage: true },
};

export function getLand({ latitude, longitude }) {
  if (longitude < -30) {
    return "america";
  }
  return latitude < -10 && longitude > 110 ? "australia" : "oldWorld";
}

const CLIMB = { speed: 0.75, round: 560 };
const SANDBOARD = { round: 90, long: 9 };

const CARAVAN = { round: 640, speed: 1.05, wait: 170 };
// How many meters each one goes behind the herder, and what it does at the pool.
const CAMELS = [
  { gap: 2.5, stays: "camelDrinks" },
  { gap: 7, stays: "camelLies" },
  { gap: 11.2, stays: "camel2" },
];
const LAST_GAP = 13;
// The calf stays next to its mother, a bit nearer to us.
const CALF = { gap: 4.8, nearer: 4 };
const CAMEL_STEPS = ["camel1", "camel2", "camel3", "camel2"];
// Where the rope is tied, from the foot of the middle of it, at size 1.
const HERDER_HAND = { x: -8, y: 26 };
const HALTER = { x: 48, y: 71 };
const SADDLE = { x: -14, y: 62 };

const PLAY = { hours: [16.2, 18.4], speed: 2.6, seconds: 3.4, boy: 272, girl: 338, foot: 262 };
// The hours of the hot months and of the cool ones.
const GARDENER_HOURS = {
  hot: [
    [6, 9.5],
    [17, 19],
  ],
  cool: [
    [8, 11.6],
    [14, 16.6],
  ],
};
const PICNIC = { x: 402, foot: 270, hours: { hot: [17.6, 20.6], cool: [13, 16.4] } };
// middle: how far the high part of the truck is from its middle. It hides the family when they get in and out.
const TRUCK = { foot: 283, speed: 4, right: 760, left: -110, stop: 9, middle: 14 };

const DONKEY = { x: 606, foot: 247 };
const DOVES = { count: 5, x: 292, foot: 246, round: 150, stay: 110, flight: 2.6 };
const DOVE_TREE = { x: 412, y: 150 };
const POOL = { x: 330, y: 226, wide: 80, high: 9 };
const LIZARD = { x: 352, foot: 292, round: 260 };

// Who crosses the sand: the pictures of the walk and of the stops, the speed, and how many meters a picture lasts.
const CROSSINGS = {
  fennec: {
    walks: ["fennec1", "fennec2"],
    looks: ["fennecSits", "fennecDigs", "fennecSits"],
    speed: 1.5,
    steps: 0.24,
  },
  coyote: { walks: ["coyote1", "coyote2"], looks: ["coyoteStands"], speed: 1.6, steps: 0.42 },
  roadrunner: {
    walks: ["roadrunner1"],
    looks: ["roadrunner2", "roadrunner2", "roadrunner2"],
    speed: 4.2,
    steps: 0.3,
  },
};

const isBirdPassage = ({ place, yearMonth }) =>
  place.latitude > 0 && PASSAGES.some((span) => isIn(span, yearMonth));

// How much sand and dust the wind has in the air, from 0 to 1. Rain takes it out.
export function getDust({ wind, rain }) {
  return step(wind, 1.45, 2.2) * (1 - Math.min(1, 2 * rain));
}

const isBadForPlay = ({ weather }) =>
  weather.rain > 0.1 || weather.isStormy || getDust(weather) > 0.4;

export function makeLife({ stage, art, screen }) {
  const floor = makeStanding(stage, { horizon: HORIZON, eye: EYE });
  const { drawOnWay } = floor;
  const parties = ["olderCouple", "family", "dogMan", "woman"];
  const strolls = makeStrolls([{ ...STROLL_WAY, parties, share: 0.7 }]);
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // Sand flies off the crest to the side where the wind goes, and falls down the lee side.
  function drawPlumes({ time, weather, getWind }) {
    const power = step(weather.wind, 0.7, 2) * (1 - Math.min(1, 2 * weather.rain));
    if (power === 0) {
      return;
    }
    for (let i = 0; i < 34; i++) {
      const turn = time / (1.7 + getRandom(i, 1)) + getRandom(i, 2);
      const share = turn % 1;
      const at = getRandom(i + 40 * Math.floor(turn), 3) * (RIDGE.length - 1);
      const [from, to] = [RIDGE[Math.floor(at)], RIDGE[Math.floor(at) + 1]];
      const x = from.x + (to.x - from.x) * (at % 1);
      const y = from.y + (to.y - from.y) * (at % 1);
      const isStreak = i % 2 === 0;
      stage.add({
        piece: isStreak ? "streakShort" : "cloudRagged",
        x: x + (6 + 38 * power) * share,
        foot: y + 3 - 7 * share * power + 5 * share * share,
        far: getDepth(getDuneAway(y)) - 0.01,
        mode: MODE.smoke,
        size: (isStreak ? 0.16 : 0.07) + 0.14 * share * (0.5 + power),
        alpha: 0.6 * power * clamp(0.35 + getWind(x)) * Math.min(1, share * 5) * (1 - share),
        snow: 1,
      });
    }
  }

  function drawDates({ time, yearMonth, getWind }) {
    const isRipe = isIn(RIPE_DATES, yearMonth);
    if (!isRipe && !isIn(GREEN_DATES, yearMonth)) {
      return;
    }
    const piece = isRipe ? "datesRipe" : "datesGreen";
    const { units } = stage.pieces[piece];
    DATES.forEach(({ x, y, foot }, i) => {
      const size = floor.getSize(foot) * 0.72;
      // A sprite turns around its foot, and a bunch hangs from its top.
      const turn = 0.09 * getWind(x) * Math.sin(time * 2.1 + i * 1.7);
      stage.add({
        piece,
        x: x - units * size * Math.sin(turn),
        foot: y + units * size,
        far: floor.getFar(foot) - 0.01,
        size,
        turn,
      });
    });
  }

  function drawRope(from, to) {
    const low = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + 3 };
    const line = { width: 0.8, color: ROPE, far: Math.min(from.far, to.far) - 0.002 };
    stage.addLine(from, low, line);
    stage.addLine(low, to, line);
  }

  // The herder leads his camels to the pool. They drink and rest, and go on.
  function drawCaravan(now) {
    const { time, clock, hour, weather } = now;
    const slot = Math.floor(time / CARAVAN.round);
    const isTime = clock > 6 && clock < 19.5 && hour.night < 0.4;
    if (!isTime || weather.isStormy || weather.rain > 0.5 || getRandom(slot, 11) > 0.72) {
      return;
    }
    const seconds = time - (slot + 0.15 * getRandom(slot, 12)) * CARAVAN.round;
    const stops = [{ at: DRINK_AT, wait: CARAVAN.wait }];
    const length = CARAVAN_WAY.length + LAST_GAP;
    const lead = getJourney({ length, speed: CARAVAN.speed, stops }, seconds);
    if (lead === null) {
      return;
    }
    const isHalting = lead.stop === 0;
    const isResting = isHalting && lead.waited > 4 && lead.waited < CARAVAN.wait - 5;
    const getPlace = (gap) => {
      const meters = lead.meters - gap;
      const isOut = meters < 0 || meters > CARAVAN_WAY.length;
      return isOut ? null : { meters, ...CARAVAN_WAY.at(meters) };
    };
    const getKnot = ({ x, foot, far }, spot) => {
      const size = floor.getSize(foot);
      return { x: x + spot.x * size, y: foot - spot.y * size, far };
    };
    const herder = getPlace(0);
    if (herder !== null) {
      const look = { pieces: isHalting ? ["herder2"] : ["herder2", "herder1"], steps: 0.7 };
      drawOnWay(CARAVAN_WAY, herder.meters, look, now);
    }
    let knot = herder && getKnot(herder, HERDER_HAND);
    CAMELS.forEach(({ gap, stays }, i) => {
      const place = getPlace(gap);
      if (place === null) {
        knot = null;
        return;
      }
      const { x, foot, side } = place;
      const walks = CAMEL_STEPS[Math.floor(place.meters / 0.85 + i) % CAMEL_STEPS.length];
      // It lifts its head between two drinks.
      const isUp = stays === "camelDrinks" && getRandom(Math.floor(time / 9), 13) > 0.7;
      const rests = isResting && !isUp ? stays : "camel2";
      floor.draw(isHalting ? rests : walks, { x, foot, side }, now);
      if (knot !== null && !isResting) {
        drawRope(knot, getKnot(place, HALTER));
      }
      knot = getKnot(place, SADDLE);
    });
    const calf = getPlace(CALF.gap);
    if (calf !== null) {
      const walks = Math.floor(calf.meters / 0.45) % 2 === 0 ? "calf1" : "calf2";
      floor.draw(isHalting ? "calf2" : walks, { ...calf, foot: calf.foot + CALF.nearer }, now);
    }
  }

  // Up the crest to the peak, a picture of the view, and down again.
  function drawClimber(now) {
    const { time, clock, hour, yearMonth, sun } = now;
    const slot = Math.floor(time / CLIMB.round);
    const isTooHot = isIn(HOT, yearMonth) && clock > 10 && clock < 16;
    if (isTooHot || isBadForPlay(now) || hour.night > 0.5 || getRandom(slot, 21) > 0.75) {
      return;
    }
    const stops = [{ at: CREST_LENGTH, wait: 50 + 90 * getRandom(slot, 22) }];
    const seconds = time - (slot + 0.2 * getRandom(slot, 23)) * CLIMB.round;
    const at = getJourney({ length: 2 * CREST_LENGTH, speed: CLIMB.speed, stops }, seconds);
    if (at === null) {
      return;
    }
    const isBack = at.meters > CREST_LENGTH;
    const { x, foot, side } = getCrestPlace(isBack ? 2 * CREST_LENGTH - at.meters : at.meters);
    const walks = Math.floor(at.meters / 0.7) % 2 === 0 ? "hiker1" : "hiker2";
    const piece = at.stop === 0 ? "hikerLooks" : walks;
    const far = getDepth(getDuneAway(foot)) - 0.012;
    const size = floor.getSize(HORIZON + getDuneMeter(foot) * EYE);
    const look = { piece, x, foot, size, side: isBack ? -side : side };
    if (hour.shadow > 0) {
      const lean = (x - sun.x) * 0.04;
      const alpha = 0.3 * hour.shadow;
      stage.add({ ...look, far, order: far, mode: MODE.shadow, alpha, stretch: -0.25, lean });
    }
    stage.add({ ...look, far });
  }

  // Over the skyline of the dune and down its steep side in soft bows. The run ends behind the reeds.
  function drawSandboard(now) {
    const { time, clock } = now;
    const slot = Math.floor(time / SANDBOARD.round);
    const isTime = (clock > 7 && clock < 10) || (clock > 15.3 && clock < 18.6);
    const seconds = time - (slot + 0.5 * getRandom(slot, 32)) * SANDBOARD.round;
    const isOut = seconds < 0 || seconds > SANDBOARD.long;
    if (!isTime || isOut || isBadForPlay(now) || getRandom(slot, 31) > 0.5) {
      return;
    }
    // Slow over the edge, fast in the middle.
    const getAt = (when) => {
      const share = step(when / SANDBOARD.long, -0.12, 1.02);
      return { x: 246 + 104 * share + 5 * Math.sin(share * 13), y: 84 + 126 * share };
    };
    const { x, y } = getAt(seconds);
    const next = getAt(seconds + 0.1);
    stage.add({
      piece: "sandboard",
      x,
      foot: y,
      far: getDepth(getDuneAway(y)) - 0.012,
      size: floor.getSize(HORIZON + getDuneMeter(y) * EYE),
      turn: 0.62 * Math.atan2(next.y - y, next.x - x),
    });
    for (let i = 1; i < 9; i++) {
      const old = getAt(seconds - i * 0.13);
      stage.add({
        piece: "cloudSoft",
        x: old.x,
        foot: old.y + 1.2,
        far: getDepth(getDuneAway(old.y)) - 0.01,
        mode: MODE.smoke,
        size: 0.03 + 0.012 * i,
        alpha: 0.5 * (1 - i / 9) * clamp(seconds),
        snow: 1,
      });
    }
  }

  function drawTruck({ x, side, seconds, isDriving }, now) {
    const { foot } = TRUCK;
    if (isDriving) {
      const dry = 1 - Math.min(1, 2 * now.weather.rain);
      const trail = { x: x - side * 52, foot, side, amount: 1, dry, seconds };
      drawTrail(stage, floor, trail, now);
    }
    const up = isDriving ? 0.5 * Math.abs(Math.sin(seconds * 9)) : 0;
    floor.draw("truck", { x, foot, side, up }, now);
    if (now.hour.lamp > 0) {
      const glow = {
        color: LAMP_LIGHT,
        far: floor.getFar(foot) - 0.01,
        alpha: 0.9 * now.hour.lamp,
      };
      stage.addGlow({ x: x + side * 70, y: foot - 26, radius: 13, ...glow, star: 2 });
    }
  }

  function drawPassingTruck({ seconds, seed }, now) {
    const side = getRandom(seed, 131) > 0.5 ? 1 : -1;
    const way = seconds * TRUCK.speed * floor.getMeter(TRUCK.foot);
    if (way < TRUCK.right - TRUCK.left) {
      const x = side > 0 ? TRUCK.left + way : TRUCK.right - way;
      drawTruck({ x, side, seconds, isDriving: true }, now);
    }
  }

  // The truck stops before their rug, and when it drives on, they sit there. In the evening it takes them home: the same
  // drive the other way.
  function drawPicnic(now) {
    const { time, clock, yearMonth } = now;
    const [from, to] = isIn(HOT, yearMonth) ? PICNIC.hours.hot : PICNIC.hours.cool;
    const day = Math.floor(time / DAY_SECONDS);
    if (clock < from || clock > to || isBadForPlay(now) || getRandom(day, 41) > 0.8) {
      return;
    }
    const isEnd = to - clock < clock - from;
    const seconds = Math.min(clock - from, to - clock) * 3600;
    const side = isEnd ? 1 : -1;
    const stopAt = PICNIC.x + side * TRUCK.middle;
    const speed = TRUCK.speed * floor.getMeter(TRUCK.foot);
    const arrival = (TRUCK.right - stopAt) / speed;
    if (seconds > arrival + TRUCK.stop / 2) {
      const pours = getRandom(Math.floor(time / 6), 42) > 0.6;
      floor.draw(pours ? "familyPours" : "familyTalks", PICNIC, now);
    }
    const isComing = seconds < arrival;
    const past = Math.max(0, seconds - arrival - TRUCK.stop);
    const x = isComing ? TRUCK.right - seconds * speed : stopAt - past * speed;
    if (x > TRUCK.left) {
      drawTruck({ x, side, seconds, isDriving: isComing || past > 0 }, now);
    }
  }

  // Two children come out of the house and play ball on the sand until it gets late.
  function drawChildren(now) {
    const { time, clock } = now;
    const [from, to] = PLAY.hours;
    const day = Math.floor(time / DAY_SECONDS);
    if (clock < from || clock > to || isBadForPlay(now) || getRandom(day, 51) > 0.85) {
      return;
    }
    const isBack = to - clock < clock - from;
    const seconds = Math.min(clock - from, to - clock) * 3600;
    const beat = (time / PLAY.seconds) % 1;
    const players = [
      { name: "boy", home: PLAY.boy, delay: 0, isKick: beat < 0.1, turned: 1 },
      // She is painted with her face to the left.
      { name: "girl", home: PLAY.girl, delay: 1.4, isKick: beat > 0.5 && beat < 0.6, turned: -1 },
    ];
    let isPlaying = true;
    for (const { name, home, delay, isKick, turned } of players) {
      const run = Math.max(0, (seconds - delay) * PLAY.speed);
      const up = 2 * Math.abs(Math.sin(time * 8 + delay));
      if (run < YARD_WAY.length) {
        isPlaying = false;
        drawOnWay(YARD_WAY, run, { pieces: [`${name}Runs`], steps: 1, isBack, turned, up }, now);
        continue;
      }
      // From the end of the way over the sand to the place in the game.
      const end = YARD_WAY.at(YARD_WAY.length).x;
      const rest = (run - YARD_WAY.length) * floor.getMeter(PLAY.foot);
      const isThere = rest >= Math.abs(home - end);
      isPlaying &&= isThere;
      const way = Math.sign(home - end);
      const jog = 5 * Math.sin(time * 1.1 + delay) * clamp(seconds / 40 - 0.5);
      const x = isThere ? home + jog : end + way * rest;
      const side = isThere ? 1 : way * turned * (isBack ? -1 : 1);
      const kicks = isKick && isThere;
      const piece = kicks ? `${name}Kicks` : `${name}Runs`;
      floor.draw(piece, { x, foot: PLAY.foot, side, up: kicks ? 0 : 0.7 * up }, now);
    }
    // The pictures of a kick have the ball in them.
    const flight = [0.1, 0.6].map((start) => (beat - start) / 0.4);
    const toGirl = flight[0] > 0 && flight[0] < 1;
    if (isPlaying && (toGirl || flight[1] > 0)) {
      const share = toGirl ? flight[0] : flight[1];
      const [start, end] = toGirl ? [PLAY.boy, PLAY.girl] : [PLAY.girl, PLAY.boy];
      const high = getRandom(Math.floor(time / PLAY.seconds), 52);
      const up = 52 * share * (1 - share) * high;
      floor.draw("ball", { x: start + (end - start) * share, foot: PLAY.foot, up }, now);
    }
  }

  // He comes out of the house, works in the bed, and goes in again when it gets hot.
  function drawGardener(now) {
    const { time, clock, weather, yearMonth } = now;
    const spans = GARDENER_HOURS[isIn(HOT, yearMonth) ? "hot" : "cool"];
    const span = spans.find(([from, to]) => clock > from && clock < to);
    if (span === undefined || weather.rain > 0.4 || weather.isStormy) {
      return;
    }
    const seconds = Math.min(clock - span[0], span[1] - clock) * 3600;
    const meters = Math.min(BED_WAY.length, seconds * 1.1);
    const isThere = meters === BED_WAY.length;
    const isBack = !isThere && span[1] - clock < clock - span[0];
    const { x, foot } = BED_WAY.at(meters);
    const rests = getRandom(Math.floor(time / 16), 61) < 0.2;
    const hoes = isThere && !rests && (time / 1.5) % 1 < 0.6;
    const up = isThere ? 0 : 0.7 * Math.abs(Math.sin(time * 5));
    const place = { x, foot, side: isBack ? -1 : 1, up, wade: 0.13, nearer: 0.03 };
    floor.draw(hoes ? "gardenerHoes" : "gardener", place, now);
  }

  function drawBasketWoman({ seconds, seed }, now) {
    const { length } = BASKET_WAY;
    const at = getJourney({ length, speed: 1.2 }, seconds);
    if (at !== null) {
      const isBack = getRandom(seed, 65) > 0.5;
      const meters = isBack ? length - at.meters : at.meters;
      drawOnWay(BASKET_WAY, meters, { pieces: ["basket1", "basket2"], steps: 0.62, isBack }, now);
    }
  }

  // It lives here: it eats, and now and then it looks up or turns around.
  function drawDonkey(now) {
    const looks = getRandom(Math.floor(now.time / 23), 71) > 0.62;
    const side = getRandom(Math.floor(now.time / 95), 72) > 0.4 ? -1 : 1;
    floor.draw(looks ? "donkey2" : "donkeyEats", { ...DONKEY, side }, now);
  }

  // They come down from the palms to drink and to look for seeds, and all fly up again.
  function drawDoves(now) {
    const { time, hour, weather } = now;
    const slot = Math.floor(time / DOVES.round);
    if (hour.night > 0.2 || weather.isStormy || getRandom(slot, 81) > 0.75) {
      return;
    }
    for (let i = 0; i < DOVES.count; i++) {
      const own = time - slot * DOVES.round - 0.7 * i;
      const x = DOVES.x + 17 * i + 12 * getRandom(slot + i, 82);
      const foot = DOVES.foot + 9 * getRandom(slot + i, 83);
      const share = clamp(Math.min(own, DOVES.stay - own) / DOVES.flight);
      if (share === 0) {
        continue;
      }
      if (share === 1) {
        const pecks = getRandom(Math.floor(time / 0.7 + i), 84 + i) > 0.45;
        const side = getRandom(Math.floor(time / 5 + i), 90) > 0.5 ? 1 : -1;
        floor.draw(pecks ? "dovePecks" : "dove", { x, foot, side }, now);
        continue;
      }
      const soft = step(share, 0, 1);
      const row = 200 + (foot - 200) * share;
      stage.add({
        piece: Math.floor(time * 10 + i) % 2 === 0 ? "doveUp" : "doveDown",
        x: DOVE_TREE.x + (x - DOVE_TREE.x) * soft,
        foot: DOVE_TREE.y + (foot - DOVE_TREE.y) * soft,
        far: floor.getFar(row),
        size: floor.getSize(row),
        side: own > DOVES.stay / 2 ? 1 : -1,
      });
    }
  }

  // In the first hours of the day they fly over far land to drink, fast and close together.
  function drawSandgrouse({ seconds, seed }) {
    const side = getRandom(seed, 91) > 0.5 ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const way = seconds * 74 - 24 * i - 14 * getRandom(i, 92);
      stage.add({
        piece: Math.floor(seconds * 9 + i * 0.7) % 2 === 0 ? "sandgrouseUp" : "sandgrouseDown",
        x: side > 0 ? -40 + way : 680 - way,
        foot: 104 + 20 * getRandom(i, 93) + 12 * Math.sin(way / 120) + 4 * Math.sin(way / 23 + i),
        far: getDepth(3.4),
        size: 0.62,
        side,
      });
    }
  }

  // A dragonfly stands in the air over the pool, and then it is somewhere else in no time.
  function drawDragonflies({ time, hour, weather, season }) {
    if (!season.isWarm || hour.night > 0.1 || weather.rain > 0 || weather.wind > 1.3) {
      return;
    }
    for (let i = 0; i < 3; i++) {
      const at = time / 2.7 + i * 0.4;
      const number = Math.floor(at);
      const share = step(at - number, 0.68, 1);
      const getAt = (seed) => {
        const from = getRandom(number + i * 57, seed) - 0.5;
        const to = getRandom(number + 1 + i * 57, seed) - 0.5;
        return { place: from + (to - from) * share, side: to > from ? 1 : -1 };
      };
      const across = getAt(101);
      stage.add({
        piece: Math.floor(time * 16 + i) % 2 === 0 ? "dragonflyUp" : "dragonflyFlat",
        x: POOL.x + 2 * POOL.wide * across.place,
        foot: POOL.y - 5 + 2 * POOL.high * getAt(102).place,
        far: getDepth(2.6),
        size: 0.95,
        side: across.side,
      });
    }
  }

  // An animal crosses the sand, stops and looks around.
  function drawCrossing({ seconds, seed }, { walks, looks, speed, steps }, now) {
    const { length } = NIGHT_WAY;
    const stops = looks.map((_, i) => ({
      at: length * ((i + 0.7 + 0.4 * getRandom(seed, 111 + i)) / (looks.length + 0.8)),
      wait: 5 + 8 * getRandom(seed, 115 + i),
    }));
    const at = getJourney({ length, speed, stops }, seconds);
    if (at === null) {
      return;
    }
    const isBack = getRandom(seed, 118) > 0.5;
    const meters = isBack ? length - at.meters : at.meters;
    const pieces = at.stop === -1 ? walks : [looks[at.stop]];
    drawOnWay(NIGHT_WAY, meters, { pieces, steps, isBack }, now);
  }

  // It lies on the warm sand, comes out of the shade of the thorn bush, and runs back into it.
  function drawLizard(now) {
    const { time, clock, hour, weather, yearMonth } = now;
    const slot = Math.floor(time / LIZARD.round);
    const isWarm = isIn(HOT, yearMonth) || (clock > 11 && clock < 15);
    if (!isWarm || hour.night > 0 || weather.rain > 0.1 || getRandom(slot, 121) > 0.7) {
      return;
    }
    const seconds = time - slot * LIZARD.round;
    const share = clamp(Math.min(seconds - 4, LIZARD.round - 30 - seconds) / 1.6);
    if (share > 0) {
      const side = seconds > LIZARD.round / 2 ? 1 : -1;
      const place = { x: LIZARD.x - 34 * share, foot: LIZARD.foot - 6 * (1 - share), side };
      floor.draw(share < 1 ? "lizardRuns" : "lizard", place, now);
    }
  }

  const isDay = ({ night, isRough }) => night < 0.2 && !isRough;
  const moments = [
    { id: "truck", slots: 1, weight: ({ isRough }) => (isRough ? 0 : 0.9) },
    { id: "basket", slots: 1, weight: (state) => (state.hasVillage && isDay(state) ? 1.5 : 0) },
    {
      id: "sandgrouse",
      slots: 1,
      weight: (state) => {
        const isMorning = state.clock > 6.4 && state.clock < 9.6;
        return state.hasVillage && isDay(state) && isMorning ? 2 : 0;
      },
    },
    { id: "storks", slots: 3, weight: (state) => (state.hasStorks && isDay(state) ? 1.2 : 0) },
    {
      id: "nightAnimal",
      slots: 2,
      weight: (state) => (state.hasNightAnimal && state.night > 0.6 && !state.isRough ? 3 : 0),
    },
    {
      id: "dayAnimal",
      slots: 1,
      weight: (state) => (state.hasDayAnimal && isDay(state) ? 1.6 : 0),
    },
    {
      id: "dustDevil",
      slots: 2,
      weight: (state) => (isDay(state) && state.clock > 10.5 && state.clock < 16 ? 0.9 : 0),
    },
  ];

  function drawMoments(now, home) {
    const { time, clock, hour, weather } = now;
    const state = {
      clock,
      night: hour.night,
      isRough: weather.rain > 0.4 || weather.isStormy || getDust(weather) > 0.5,
      hasVillage: home.hasVillage,
      hasStorks: home.hasVillage && isBirdPassage(now),
      hasNightAnimal: home.night !== null,
      hasDayAnimal: home.day !== null,
    };
    const draws = {
      truck: (event) => drawPassingTruck(event, now),
      basket: (event) => drawBasketWoman(event, now),
      sandgrouse: drawSandgrouse,
      storks: (event) =>
        drawCircling(stage, { piece: "storkFlies", x: 400, y: 62, count: 3, size: 0.26, ...event }),
      nightAnimal: (event) => drawCrossing(event, CROSSINGS[home.night], now),
      dayAnimal: (event) => drawCrossing(event, CROSSINGS[home.day], now),
      dustDevil: ({ seconds, seed }) => {
        const x = 560 + 50 * getRandom(seed, 133);
        drawDustDevil(stage, floor, { x, foot: 184 + 5 * getRandom(seed, 132), seconds }, now);
      },
    };
    for (const event of getMoments(moments, time, state, now.shows)) {
      draws[event.id](event);
    }
  }

  // The oven in the yard behind the house, in the morning and in the evening.
  function drawOven(now) {
    const bakes = [6.6, 18.4].some((hour) => Math.abs(now.clock - hour) < 0.8);
    if (bakes && !now.weather.isStormy) {
      const look = { high: 40, drift: [4, 30], size: [0.04, 0.2], alpha: 0.45 };
      drawSmoke(stage, { x: 527, y: 172, far: getDepth(5.2), ...look }, now);
    }
  }

  function drawWalkers(now) {
    const { time, clock, season, hour, sun } = now;
    const crowd = { time, clock, isCold: !season.isWarm, isWet: isBadForPlay(now) };
    const actors = strolls.getActors(crowd);
    walkers.drawAll(actors, (actor) => ({
      shadow: 0.3 * hour.shadow,
      lean: (actor.x - sun.x) * 0.04,
    }));
  }

  // The air of a sandstorm is brown and hides what is far away.
  function getAir({ hour, weather }) {
    const dust = getDust(weather);
    if (dust === 0) {
      return {};
    }
    const mist = hour.mist.map((value) => value / 255);
    const light = getLightness(hour.mist);
    const brown = [1.04, 0.8, 0.54].map((share) => light * share);
    return {
      uMist: mist.map((value, i) => value + (brown[i] - value) * dust),
      uFog: Math.max(weather.fog, 0.9 * dust),
      // Dust is everywhere at once: it does not rise from the ground like fog.
      uFogRise: Math.max(weather.fog, step(dust, 0, 0.05)),
    };
  }

  function draw(now) {
    const { time, clock, hour, weather, season, yearMonth, getWind } = now;
    const home = LANDS[getLand(now.place)];
    const dust = getDust(weather);
    const cloudy = { ...weather, fog: Math.max(weather.fog, dust) };
    drawClouds(stage, CLOUDS, { ...now, weather: cloudy });
    drawPlumes(now);
    drawDates(now);
    drawOven(now);
    if (now.shows("donkey")) {
      drawDonkey(now);
    }
    if (now.shows("gardener")) {
      drawGardener(now);
    }
    if (now.shows("children")) {
      drawChildren(now);
    }
    if (now.shows("climber")) {
      drawClimber(now);
    }
    if (now.shows("sandboard")) {
      drawSandboard(now);
    }
    if (home.hasVillage) {
      if (now.shows("caravan")) {
        drawCaravan(now);
      }
      if (now.shows("picnic")) {
        drawPicnic(now);
      }
    } else {
      if (now.shows("walkers")) {
        drawWalkers(now);
      }
    }
    if (now.shows("doves")) {
      drawDoves(now);
    }
    drawDragonflies(now);
    if (now.shows("lizard")) {
      drawLizard(now);
    }
    if (now.shows("swallows") && isBirdPassage(now)) {
      drawSwallows(stage, { middle: 150, high: 62 }, now);
    }
    drawMoments(now, home);
    // The young wheat of winter is ripe in April, and the millet of summer in October.
    const isRipe = Math.max(
      step(yearMonth, 2.8, 3.8) * (1 - step(yearMonth, 4.8, 5.2)),
      step(yearMonth, 8.8, 9.6) * (1 - step(yearMonth, 10.4, 10.8)),
    );
    // Hot air shakes over the sand when the sun is high.
    const heat =
      step(clock, 9.5, 12) * (1 - step(clock, 16, 18)) * (1 - weather.cover) * hour.beams;
    const trickle = getNoise(time * 1.9, 5);
    return {
      values: {
        ...getAir(now),
        uDry: 0.9 * isRipe,
        uSandDrift: (0.12 + 0.88 * step(weather.wind, 0.6, 1.9)) * (1 - weather.rain),
        uHeat: heat * (season.isWarm ? 1 : 0.35) * (1 - dust),
      },
      sounds: {
        // Water runs through the small channels.
        water: { volume: 0.014 + 0.016 * trickle, hertz: 900 + 500 * trickle },
        // Palm leaves are dry and hard.
        leaves: 0.65 + 0.25 * getWind(430),
      },
    };
  }

  return { draw };
}
