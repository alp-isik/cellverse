// What lives in the forest: rays of sun, fireflies, falling leaves, a bridge that swings under who walks over it, an
// owl, and the animals of the gorge.

import { WIDTH } from "../../engine/grid.js";
import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments, isRoughWeather } from "../../life/moments.js";
import { getDepth } from "../../whole/floor.js";
import { drawLeaves } from "../../whole/leaves.js";
import { makeStrolls } from "../../whole/strolls.js";
import { makeWalkers } from "../../whole/walkers.js";

export { STREAM_WATER as WATER } from "../../whole/shaders/stream.js";

const HORIZON = 262;
// The bridge hangs between the 2 platforms: where its deck begins and ends, and how deep it hangs, in units.
const BRIDGE = { left: 151, right: 551, deck: 182.5, sag: 31.5, far: getDepth(0.72) };
const ADULT = 42;
const UNITS_PER_METER = ADULT / 1.74;
const SLICES = 72;

const FIREFLIES = 34;
const FIREFLY_COLOR = [0.86, 1, 0.36];
const OWL = { x: 184, foot: 57, far: getDepth(0.5) };
// The big mossy stone at the left: a deer comes out from behind the giant tree, and stops on top of it.
const DEER = { from: 150, to: 246, size: 0.72, far: getDepth(0.62) };
const getStone = (x) => 276 - 15.5 * step(x, 165, 232);
// The rail of the right platform, where a squirrel runs, and the places where a wren sits.
const RAIL = { from: 655, to: 566, foot: 154, far: getDepth(0.48) };
const WREN_PLACES = [
  { x: 135.5, y: 149.5 },
  { x: 571, y: 154 },
  { x: 215, y: 41 },
  { x: 509, y: 303.5 },
];

const ROUTE = {
  length: (WIDTH + 80) / UNITS_PER_METER,
  at: (meters) => {
    const x = -40 + meters * UNITS_PER_METER;
    return { x, foot: getDeck(x), adult: ADULT, far: BRIDGE.far - 0.01, side: 1 };
  },
  parties: ["dad", "dogWalkers", "boy", "family", "dogMan", "olderCouple", "woman"],
  stops: [{ at: 14, wait: [12, 45] }],
  share: 0.75,
};

// The row of the deck, when nobody is on the bridge.
function getDeck(x) {
  const share = (2 * (x - BRIDGE.left)) / (BRIDGE.right - BRIDGE.left) - 1;
  return BRIDGE.deck + (Math.abs(share) < 1 ? BRIDGE.sag * (1 - share * share) : 0);
}

export function makeLife({ stage, art, screen }) {
  const strolls = makeStrolls([ROUTE], { man: "hikerMan", woman: "hikerWoman" });
  const walkers = makeWalkers({ stage, art, screen, horizon: HORIZON });

  // How far the wind and the walkers push the bridge down at x. Each step gives it a small bounce.
  function getSwing(x, { time, getWind }, actors) {
    const share = (x - BRIDGE.left) / (BRIDGE.right - BRIDGE.left);
    if (share <= 0 || share >= 1) {
      return 0;
    }
    const wind = getWind(320);
    let push =
      (0.5 + 1.5 * wind) * Math.sin(Math.PI * share) * Math.sin(time * 1.15) +
      (0.3 + 0.9 * wind) * Math.sin(2 * Math.PI * share) * Math.sin(time * 1.9 + 1);
    for (const actor of actors) {
      const on = clamp((actor.x - BRIDGE.left) / 40) * clamp((BRIDGE.right - actor.x) / 40);
      const near = Math.exp(-(((x - actor.x) / 90) ** 2));
      const bounce = actor.pose === "walk" ? 0.5 * Math.sin(actor.meters * 8.4) : 0;
      push += on * near * (1.1 + bounce) * (actor.name === "dog" ? 0.3 : 1);
    }
    return push * Math.sin(Math.PI * share) ** 0.5;
  }

  // The bridge in thin slices, each one a bit higher or lower. The near rail comes once more, in front of the people.
  function drawBridge(now, actors) {
    const { width, unit, place } = stage.pieces.bridge;
    const [middle, bottom] = place;
    const rail = stage.pieces.bridgeRail.place;
    for (let i = 0; i < SLICES; i++) {
      const part = [i / SLICES, (i + 1) / SLICES];
      const x = middle + ((part[0] + part[1]) / 2 - 0.5) * (width / unit);
      const swing = getSwing(x, now, actors);
      const { far } = BRIDGE;
      const { snow } = now.season;
      stage.add({ piece: "bridge", x: middle, foot: bottom + swing, far, part, snow });
      stage.add({
        piece: "bridgeRail",
        x: rail[0],
        foot: rail[1] + swing,
        far: far - 0.02,
        part,
        snow,
      });
    }
  }

  function drawPeople(now, actors) {
    for (const actor of actors) {
      walkers.draw({ ...actor, foot: actor.foot + getSwing(actor.x, now, actors) });
      if (actor.owner) {
        const push = getSwing(actor.x, now, actors);
        walkers.drawLeash(
          { ...actor.owner, foot: actor.owner.foot + push },
          { ...actor, foot: actor.foot + push },
        );
      }
    }
  }

  // Each firefly blinks at its own moment, and wanders between the ferns and the bridge.
  function drawFireflies({ time, hour, season, weather }) {
    const amount = clamp((hour.night - 0.25) * 3) * (season.isWarm ? 1 : 0) * (1 - weather.rain);
    if (amount === 0) {
      return;
    }
    for (let i = 0; i < FIREFLIES; i++) {
      const beat = (time / (3.4 + 2.6 * getRandom(i, 1)) + getRandom(i, 2)) % 1;
      const light = beat < 0.42 ? Math.sin((beat / 0.42) * Math.PI) ** 2 : 0;
      if (light < 0.03) {
        continue;
      }
      const x = 90 + 470 * getRandom(i, 3) + 46 * (getNoise(time / 9, i * 7) - 0.5);
      const y = 215 + 120 * getRandom(i, 4) + 34 * (getNoise(time / 7, i * 7 + 3) - 0.5);
      const far = getDepth(0.4 + 2.2 * getRandom(i, 5));
      const radius = 9 - 5 * far;
      stage.addGlow({ x, y, radius, color: FIREFLY_COLOR, far, alpha: light * amount, star: 1.4 });
    }
  }

  // It sleeps on its branch by day. In the dark it looks around, and now and then it flies off and comes back.
  function drawOwl({ time, hour, weather, shows }) {
    const isAwake = hour.night > 0.45;
    const trip = time % 210;
    if (isAwake && shows("owlFlight") && trip > 170 && weather.rain < 0.3 && !weather.isStormy) {
      const share = (trip - 170) / 40;
      const isBack = share > 0.5;
      const way = isBack ? 1 - (share - 0.5) * 2 : share * 2;
      if (way > 0.9) {
        return;
      }
      const x = OWL.x + 540 * way;
      const y = OWL.foot - 4 + 58 * Math.sin(way * Math.PI) - 34 * way;
      const isUp = Math.sin(trip * 11) > -0.2 && way % 0.34 < 0.2;
      stage.add({
        piece: isUp ? "owlUp" : "owlDown",
        x,
        foot: y,
        far: OWL.far + 0.14 * way,
        size: 1.75 - 0.6 * way,
        side: isBack ? -1 : 1,
      });
      return;
    }
    const look = Math.floor(time / 6.5);
    const isTurned = isAwake && getRandom(look, 3) > 0.55;
    const side = getRandom(look, 4) > 0.5 ? 1 : -1;
    const isBlinking = time % 4.7 < 0.16;
    const piece = !isAwake || isBlinking ? "owlAsleep" : isTurned ? "owlLooks" : "owl";
    stage.add({
      piece,
      x: OWL.x,
      foot: OWL.foot,
      far: OWL.far,
      size: 1.75,
      side: isTurned ? side : 1,
    });
  }

  // A deer comes out, eats, looks up when it hears something, and goes back.
  function drawDeer({ seconds, seed }) {
    const walk = 6;
    const stay = 75;
    const kind = getRandom(seed, 5) > 0.65 ? "stag" : "deer";
    const isLeaving = seconds > walk + stay;
    const share = isLeaving ? 1 - (seconds - walk - stay) / walk : Math.min(1, seconds / walk);
    if (share <= 0) {
      return;
    }
    const isWalking = share < 1;
    const isEating = kind === "deer" && getRandom(Math.floor(seconds / 7), seed) > 0.4;
    const isFirst = Math.floor(seconds * 2.4) % 2 === 0;
    const steps = kind === "deer" ? ["deerWalk1", "deerWalk2"] : ["stagWalk", "stag"];
    const x = DEER.from + (DEER.to - DEER.from) * share;
    stage.add({
      piece: isWalking ? steps[isFirst ? 0 : 1] : isEating ? "deerEats" : kind,
      x,
      foot: getStone(x),
      far: DEER.far,
      size: DEER.size,
      side: isLeaving ? -1 : 1,
    });
  }

  // A fox takes the bridge when nobody is on it, and sits down in the middle for a moment.
  function drawFox({ seconds, seed }, now, actors) {
    if (actors.length > 0) {
      return;
    }
    const side = getRandom(seed, 6) > 0.5 ? 1 : -1;
    const run = 6.5;
    const sit = 6 + 8 * getRandom(seed, 7);
    const isSitting = seconds > run && seconds < run + sit;
    const way = -40 + (seconds < run ? seconds : Math.max(run, seconds - sit)) * 58;
    const x = side > 0 ? way : WIDTH - way;
    const isWide = Math.floor(seconds * 5) % 2 === 0;
    stage.add({
      piece: isSitting ? "foxSits" : isWide ? "fox1" : "fox2",
      x,
      foot: getDeck(x) + getSwing(x, now, []) - (isSitting || isWide ? 0 : 0.8),
      far: BRIDGE.far - 0.01,
      side,
    });
  }

  // A squirrel runs along the rail, eats a nut and runs back.
  function drawSquirrel({ seconds, seed }) {
    const run = 1.8;
    const eat = 12 + 9 * getRandom(seed, 4);
    const isLeaving = seconds > run + eat;
    const share = isLeaving ? 1 - (seconds - run - eat) / run : Math.min(1, seconds / run);
    if (share <= 0) {
      return;
    }
    const isRunning = share < 1;
    const jump = Math.abs(Math.sin(seconds * 9));
    stage.add({
      piece: isRunning ? (jump > 0.5 ? "squirrelRuns1" : "squirrelRuns2") : "squirrel",
      x: RAIL.from + (RAIL.to - RAIL.from) * share,
      foot: RAIL.foot - (isRunning ? 1.6 * jump : 0),
      far: RAIL.far,
      size: 1.5,
      side: isLeaving ? 1 : -1,
    });
  }

  // A wren hops from place to place, and is never long anywhere.
  function drawWren({ time }) {
    const round = 23;
    const number = Math.floor(time / round);
    const seconds = time - number * round;
    const getPlace = (n) => WREN_PLACES[Math.floor(getRandom(n, 8) * WREN_PLACES.length)];
    const [from, to] = [getPlace(number), getPlace(number + 1)];
    const fly = 2.2;
    const share = clamp((seconds - round + fly) / fly);
    const isFlying = share > 0 && from !== to;
    const hop = getRandom(Math.floor(seconds * 1.3), number) > 0.75 ? 1 : 0;
    const x = isFlying ? from.x + (to.x - from.x) * share : from.x;
    const bow = 26 * Math.sin(share * Math.PI) + 1.5 * Math.sin(seconds * 30);
    const y = isFlying ? from.y + (to.y - from.y) * share - bow : from.y - hop;
    const heading = isFlying ? to.x - from.x : getRandom(Math.floor(seconds / 3), number) - 0.5;
    stage.add({
      piece: isFlying && Math.sin(seconds * 40) > -0.3 ? "wrenFlies" : "wren",
      x,
      foot: y,
      far: getDepth(0.47),
      size: 1.7,
      side: heading < 0 ? -1 : 1,
    });
  }

  const moments = [
    { id: "deer", slots: 4, weight: ({ isRough }) => (isRough ? 0 : 1.8) },
    { id: "fox", slots: 1, weight: ({ isRough, night }) => (isRough ? 0 : 0.3 + 1.6 * night) },
    {
      id: "squirrel",
      slots: 1,
      weight: ({ isRough, night }) => (isRough || night > 0.2 ? 0 : 1.4),
    },
  ];

  function drawAnimals(now, actors, isRough) {
    const { time, hour } = now;
    drawOwl(now);
    if (now.shows("wren") && hour.night < 0.2 && !isRough) {
      drawWren(now);
    }
    for (const event of getMoments(moments, time, { night: hour.night, isRough }, now.shows)) {
      if (event.id === "deer") {
        drawDeer(event);
      } else if (event.id === "fox") {
        drawFox(event, now, actors);
      } else {
        drawSquirrel(event);
      }
    }
  }

  // The rays come from over the leaves. We look the other way than at the lake, so the sun rises on the right. The lower
  // it is, the more they slant.
  function getRays({ hour, sun, weather, season }) {
    if (!sun.isSun) {
      return [0, 0, 0, 1];
    }
    const open =
      clamp((sun.height - 1) / 7) * (1 - clamp(weather.cover * 1.5)) * (1 - 0.75 * weather.fog);
    const power =
      open *
      (1 - 0.3 * clamp((sun.height - 30) / 25)) *
      (1 - 0.3 * hour.lowSun) *
      (1 - 0.45 * season.snow);
    const side = (WIDTH / 2 - sun.x) / 220;
    return [390 + side * 640, -230, power, 10];
  }

  function drawFalling(now) {
    const { season } = now;
    const look = { area: { left: -40, right: 640, top: -10, bottom: 345 }, far: [0.3, 0.6] };
    if (season.leavesFall) {
      drawLeaves(stage, { ...look, count: Math.round(34 * step(season.at, 1.7, 2.1)) }, now);
    } else if (season.isWarm) {
      drawLeaves(stage, { ...look, count: 5, isGreen: true, rest: 1.5 }, now);
    }
  }

  function draw(now) {
    const { time, clock, season, weather } = now;
    const isRough = isRoughWeather(weather);
    const actors = strolls.getActors({ time, clock, isCold: !season.isWarm, isWet: isRough });
    drawBridge(now, actors);
    if (now.shows("people")) {
      drawPeople(now, actors);
    }
    drawAnimals(now, actors, isRough);
    drawFireflies(now);
    drawFalling(now);
    // The stream never stops, but it never sounds the same.
    const run = getNoise(time * 2.3, 5);
    const water = {
      volume: 0.09 + 0.05 * run,
      hertz: 900 + 700 * getNoise(time * 3.1, 9),
      deep: 0.03,
    };
    return {
      values: { uRays: getRays(now), uSide: (WIDTH / 2 - now.sun.x) / 240 },
      sounds: { water, leaves: 1.1 },
    };
  }

  return { draw };
}
