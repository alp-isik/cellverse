// What lives on the dry hills: a windmill that turns in the real wind, smoke over the village, the people, the flock and the cat
// (see visits.js), a tractor, storks, a hoopoe, swallows and a tortoise. It follows from the clock and the time of the year
// alone.

import { DAY_SECONDS, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawButterflies } from "../../whole/butterflies.js";
import { isIn } from "../../whole/calendar.js";
import { drawCircling } from "../../whole/circling.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth } from "../../whole/floor.js";
import { drawLander } from "../../whole/lander.js";
import { MODE } from "../../whole/kinds.js";
import { drawSmoke } from "../../whole/smoke.js";
import { makeStanding } from "../../whole/standing.js";
import { drawSwallows } from "../../whole/swallows.js";
import { BEAT } from "../../puppets/acts.js";
import { makePuppets } from "../../puppets/puppets.js";
import { LAMP_LIGHT } from "../../whole/stage.js";
import { EYE, HORIZON, NET, TABLE } from "./places.js";
import { makeHillVisitors } from "./visits.js";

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

// When each of them is there, in months (see calendar.js).
const HARVEST = [9.6, 12.4];
const STORKS = [2.2, 8];
const HOOPOES = [2.9, 9.2];
const SWALLOWS = [2.5, 9.3];
const TORTOISES = [2.3, 6.2];
const FIREFLIES = [4.2, 6.3];

const MILL = { x: 257.4, y: 43.6, far: getDepth(12.8) };
const CHIMNEYS = [
  { x: 203, y: 86 },
  { x: 108.4, y: 122.5 },
  { x: 152.6, y: 141 },
  { x: 291.7, y: 100 },
  { x: 331.6, y: 118 },
  { x: 161.8, y: 101 },
];

const SMOKE = { far: getDepth(12.7), high: 20, drift: [3, 24], size: [0.035, 0.14] };

// How far the sails turn in a second of a normal wind.
const SAIL_SPEED = 0.57;
// The crates and sacks of the harvest. They stay under the tree until the last olive is home.
const HARVESTED = [
  { piece: "crates", x: 566, foot: 303 },
  { piece: "sack", x: 584, foot: 300 },
  { piece: "sack", x: 595, foot: 303 },
];
// In the warm months the table of the friends stands under the tree, with its 2 chairs.
const CHAIRS = [
  { x: TABLE.x - 27, side: 1 },
  { x: TABLE.x + 27, side: -1 },
];

// The farm track behind the wall.
const TRACTOR = { foot: 246, speed: 3.1, from: 720, to: -80 };

// How a bird of the ground looks when it stands, eats and flies.
const STORK = { stands: "stork", eats: "storkCatches", flies: ["storkFlies"] };
const HOOPOE = { stands: "hoopoe", eats: "hoopoePecks" };
// It comes from behind the old tree.
const HOOPOE_DOOR = { x: 486, foot: 297 };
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
  const puppets = makePuppets({ stage, art, screen, horizon: HORIZON, eye: EYE });
  const visitors = makeHillVisitors();

  // The sails turn around the axle as far as the wind goes. In a storm the miller stops them.
  function drawMill({ time, windTravel, weather }) {
    const now = time % DAY_SECONDS;
    const gusts = 0.6 * Math.sin(now / 7) + 0.35 * Math.sin(now / 3.1);
    const turn = weather.isStormy ? 0 : (windTravel * SAIL_SPEED + gusts) % (2 * Math.PI);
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
  function drawKitchenSmoke(now) {
    const { clock, season, weather } = now;
    const isCooking = [7.2, 12.4, 19].some((hour) => Math.abs(clock - hour) < 0.9);
    CHIMNEYS.forEach((place, seed) => {
      const isOn = season.isWarm ? isCooking && seed % 3 === 0 : isCooking || seed % 2 === 0;
      if (isOn && !weather.isStormy) {
        drawSmoke(stage, { ...place, ...SMOKE, seed }, now);
      }
    });
  }

  function drawVisitors(now) {
    const { time, clock, season, weather, yearMonth, hour, sun } = now;
    const isHarvest = isIn(HARVEST, yearMonth);
    const isHot = season.at > 0.75 && season.at < 1.3;
    const state = {
      clock,
      weather,
      isHarvest,
      isHot,
      isCold: !season.isWarm,
      isMild: season.at > 0.6,
      isWhite: season.snow > 0.2,
      hasFlowers: season.at > 0.4 && season.dry < 0.5,
      // The shepherd is out with his flock.
      hasOldMan: true,
    };
    for (const visitor of visitors.getAll(time, state, now.shows)) {
      const ground = {
        shadow: 0.32 * hour.shadow,
        lean: (visitor.x - sun.x) * 0.05,
        wade: visitor.up ? 0 : (visitor.wade ?? 0.025),
      };
      const wind = now.getWind(visitor.x);
      if (visitor.kind) {
        puppets.drawAnimal(visitor, ground, wind);
        continue;
      }
      puppets.drawPerson({ isCold: state.isCold, ...visitor }, ground, wind);
      if (visitor.act === "beat") {
        drawFallingOlives(visitor);
      }
    }
  }

  function drawUnderTree({ hour, sun, yearMonth, season }) {
    const getGround = (x) => ({ shadow: 0.3 * hour.shadow, lean: (x - sun.x) * 0.03, wade: 0.02 });
    if (isIn(HARVEST, yearMonth)) {
      // It lies flat: as near as its lower edge, and drawn before everybody on it.
      const lies = { far: floor.getFar(NET.foot + 6), order: floor.getFar(NET.foot - 12) };
      stage.add({ piece: "net", x: NET.x, foot: NET.foot + 4, ...lies });
      HARVESTED.forEach(({ piece, ...place }) => floor.draw(piece, place, { hour, sun }));
      return;
    }
    if (season.at < 0.6) {
      return;
    }
    CHAIRS.forEach((chair) =>
      puppets.drawThing(
        "chair",
        { ...chair, foot: TABLE.foot, nearer: -0.001 },
        getGround(chair.x),
      ),
    );
    puppets.drawThing("table", { ...TABLE, nearer: 0.002 }, getGround(TABLE.x));
  }

  // Each blow brings some olives down. They fall faster and faster, and jump once on the net.
  function drawFallingOlives({ x, side, seconds: acted }) {
    const beat = Math.floor(acted / BEAT);
    for (let back = 0; back < 2; back++) {
      const blow = beat - back;
      const seconds = acted - (blow + 0.6) * BEAT;
      if (blow < 1) {
        continue;
      }
      for (let i = 0; i < 9; i++) {
        const seed = blow * 9 + i;
        const own = seconds - 0.3 * getRandom(seed, 23);
        const top = 208 + 16 * getRandom(seed, 24);
        const ground = 305 + 11 * getRandom(seed, 25);
        const fall = Math.sqrt((ground - top) / 190);
        if (own < 0 || own > fall + 0.4) {
          continue;
        }
        const jump = own > fall ? 3 * Math.sin(((own - fall) / 0.4) * Math.PI) : 0;
        const at = x + side * (22 + 40 * getRandom(seed, 26));
        const y = own > fall ? ground - jump : top + 190 * own * own;
        stage.addLine(
          { x: at, y },
          { x: at, y: y - 1.5 },
          { width: 1.4, color: OLIVE_COLORS[seed % 2], far: floor.getFar(ground) },
        );
      }
    }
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
        mode: MODE.smoke,
        size: 0.05 + 0.12 * share,
        alpha: 0.4 * Math.min(1, share * 6) * (1 - share),
        snow: 0.4,
      });
    }
  }

  // It flies in, lands, walks some steps, catches a frog or a grasshopper, and flies off.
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
    const { wade, ...place } = STORK_PLACES[Math.floor(getRandom(slot, 52) * STORK_PLACES.length)];
    drawLander(
      stage,
      floor,
      { ...place, wade, seconds, long: 120, pieces: STORK, step: 5, seed: slot },
      now,
    );
  }

  // It comes from behind the old tree, looks for grubs in the ground with its long beak, and goes back there.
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
    const place = HOOPOE_PLACES[Math.floor(getRandom(slot, 62) * HOOPOE_PLACES.length)];
    drawLander(
      stage,
      floor,
      {
        ...place,
        wade: 0.08,
        seconds,
        long: 60,
        pieces: HOOPOE,
        door: HOOPOE_DOOR,
        step: 3,
        seed: slot,
      },
      now,
    );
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

  function drawFlowerVisitors(now) {
    const { season } = now;
    if (season.at > 0.5 && season.dry < 0.6) {
      const getLook = (y) => ({ far: floor.getFar(y + 6), size: 0.5 + 0.004 * (y - 210) });
      drawButterflies(stage, { flowers: BLOOMS, count: 3, seconds: 19, getLook }, now);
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
        const light = { color: LAMP_LIGHT, far: getDepth(12.6), alpha: 0.8 * hour.lamp };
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
    drawKitchenSmoke(now);
    drawUnderTree(now);
    drawVisitors(now);
    const state = {
      clock,
      isRough,
      isHarvest: isIn(HARVEST, yearMonth),
      hasStorks: isIn(STORKS, yearMonth),
    };
    for (const event of getMoments(moments, time, state, now.shows)) {
      if (event.id === "tractor") {
        drawTractor(event, now);
      } else {
        drawCircling(stage, { piece: "storkFlies", x: 380, y: 52, ...event });
      }
    }
    if (now.shows("stork")) {
      drawStork(now);
    }
    if (now.shows("hoopoe")) {
      drawHoopoe(now);
    }
    if (now.shows("swallows") && isIn(SWALLOWS, yearMonth)) {
      drawSwallows(stage, { middle: 128, high: 74 }, now);
    }
    if (now.shows("tortoise")) {
      drawTortoise(now);
    }
    drawFlowerVisitors(now);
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
