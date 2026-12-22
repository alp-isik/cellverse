// Who comes to the steppe: a shepherd with his flock and his huge Kangal dogs, a woman who gets water at the fountain, a girl
// with a kite, a rider who lets her horse drink, wild horses, and people who only pass where no village is.

import { getRandom } from "../../engine/math.js";
import {
  between,
  isInHours,
  makeGrazer,
  makeStages,
  makeStep,
  makeStride,
} from "../../whole/puppets/roles.js";
import { makeScript, makeVisitors } from "../../whole/puppets/script.js";
import { EYE, HORIZON } from "./places.js";

const stages = makeStages(HORIZON, EYE);
const { walk, act } = stages;

// Where the flock grazes, and the trough of the fountain.
const MEADOW = [
  { x: 118, foot: 284 },
  { x: 156, foot: 290 },
  { x: 196, foot: 283 },
  { x: 236, foot: 289 },
  { x: 272, foot: 284 },
  { x: 300, foot: 291 },
  { x: 90, foot: 290 },
  { x: 214, foot: 294 },
];
const TROUGH = [
  { x: 396, foot: 318 },
  { x: 400, foot: 324 },
  { x: 389, foot: 313.5 },
];
const ROAD = { x: 330, foot: 297 };

// They come over the plain from the left, eat, drink at the trough one after the other, and go on behind the fountain.
function makeFlock(random) {
  const stay = between(620, 760, random(2));
  const flock = MEADOW.map((home, i) => {
    const own = (n) => getRandom(random(3) * 1000 + i * 23, n);
    const start = { x: -50 - 12 * own(1), foot: home.foot };
    const drinks = i < TROUGH.length;
    const come = [start, home];
    const go = [
      { ...ROAD, foot: 283 + (i % 4) },
      { x: 700, foot: 284 + (i % 4) },
    ];
    const script = drinks
      ? makeDrinker(own, home, start, TROUGH[i], go, stay - i * 2)
      : makeGrazer(own, stages, {
          kind: "sheep",
          come,
          go,
          stay: stay - i * 2,
          rests: 0.06,
          reach: [30, 2.4],
        });
    return {
      kind: "sheep",
      seed: i * 3 + 1,
      wait: i * 1.9 + 2 * own(3),
      tall: 0.94 + 0.12 * own(4),
      script,
    };
  });
  const guard = { x: 172, foot: 299 };
  const other = { x: 262, foot: 301 };
  const start = { x: -60, foot: 298 };
  const list = [walk([start, guard], 1)];
  let time = 0;
  let isAtGuard = true;
  while (time < stay - 50) {
    const own = (n) => random(20 + list.length + n);
    const [a, b] = isAtGuard ? [guard, other] : [other, guard];
    const parts = [
      act("leanOnStick", between(16, 30, own(0)), own(3) < 0.5 ? -1 : 1),
      act("shade", between(4, 7, own(1)), 1),
      walk([a, b], 0.85),
      own(2) < 0.45
        ? act("sit", between(30, 55, own(3)), 1)
        : act("leanOnStick", between(12, 22, own(1)), -1),
    ];
    list.push(...parts);
    isAtGuard = !isAtGuard;
    time += parts.reduce((sum, part) => sum + (part.seconds ?? 12), 0);
  }
  list.push(walk([isAtGuard ? guard : other, ROAD, { x: 700, foot: 290 }], 1));
  const dogs = [0, 1].map((i) => ({
    kind: "kangal",
    seed: 2 + 5 * i,
    wait: 3 + 22 * i,
    wags: 0.12,
    tall: i === 0 ? 1.03 : 0.95,
    script: makeGuard((n) => random(200 + i * 60 + n), stay - 20 * i, i),
  }));
  return [
    ...flock,
    { name: "village shepherd", seed: 6, wait: 14, script: makeScript(list, makeStep("old")) },
    ...dogs,
  ];
}

// One of the thirsty ones: it goes over the road to the trough in the middle of its meal, and comes back.
function makeDrinker(own, home, start, place, go, stay) {
  const before = { x: 316, foot: 312 };
  const list = [walk([start, home], 0.85), act("graze", between(60, 150, own(5)))];
  list.push(
    walk([home, ROAD, before, place], 0.9),
    act("drink", between(18, 34, own(6)), 1),
    act("look", 4, 1),
  );
  list.push(act("drink", between(8, 16, own(7)), 1), walk([place, before, ROAD, home], 0.8));
  const left = stay - 190 - 100 * own(5);
  list.push(
    act("graze", left * 0.55),
    act("look", 6),
    act("graze", left * 0.3),
    walk([home, ...go], 0.85),
  );
  return makeScript(list, makeStride("sheep"));
}

// A Kangal does not run after sheep. It lies where it sees everything, gets up, walks once around the flock, stands and looks.
function makeGuard(random, stay, number) {
  const posts =
    number === 0
      ? [
          { x: 78, foot: 300 },
          { x: 322, foot: 286 },
          { x: 208, foot: 304 },
        ]
      : [
          { x: 330, foot: 304 },
          { x: 60, foot: 281 },
          { x: 140, foot: 278 },
        ];
  const start = { x: -60, foot: posts[0].foot };
  const list = [walk([start, posts[0]], 1.2)];
  let at = 0;
  let time = 0;
  for (let i = 0; time < stay - 60; i++) {
    const own = (n) => random(i * 5 + n);
    const lies = between(50, 110, own(0));
    const next = (at + 1 + Math.floor(2 * own(1))) % posts.length;
    list.push(
      act("look", between(5, 10, own(2))),
      act(own(3) < 0.7 ? "lie" : "sit", lies),
      act("look", between(4, 8, own(4))),
    );
    if (own(2) < 0.3) {
      list.push(act("sniff", 5));
    }
    if (next !== at) {
      list.push(walk([posts[at], posts[next]], 1.15));
    }
    at = next;
    time += lies + 26;
  }
  list.push(walk([posts[at], { x: 700, foot: 288 + 3 * number }], 1.25));
  return makeScript(list, makeStride("kangal"));
}

// They gallop in from far away, graze behind the tree, and are gone again, also in the snow.
const HERD = [0, 4.2, 7.4, 9.5, 13.6];
function makeHorses(random) {
  const pasture = [
    { x: 150, foot: 274.6 },
    { x: 208, foot: 276 },
    { x: 236, foot: 274.2 },
    { x: 262, foot: 276.4 },
    { x: 306, foot: 275 },
  ];
  const isRight = random(2) < 0.5;
  const [from, to] = isRight ? [-60, 710] : [710, -60];
  const stay = between(300, 480, random(3));
  return HERD.map((gap, i) => {
    const own = (n) => getRandom(random(4) * 1000 + i * 31, n);
    const home = pasture[isRight ? pasture.length - 1 - i : i];
    const isFoal = i === 3;
    const come = { x: from, foot: home.foot };
    const list = [{ ...walk([come, home], 7.6), gait: "gallop" }];
    let at = home;
    let time = 0;
    for (let k = 0; time < stay; k++) {
      const pick = (n) => own(10 + k * 4 + n);
      const eats = pick(0) < 0.75;
      const long = eats ? between(16, 42, pick(1)) : between(5, 12, pick(1));
      const next = { x: home.x + 26 * (pick(2) - 0.5), foot: home.foot + 1.2 * (pick(3) - 0.5) };
      list.push(act(eats ? "graze" : "look", long, pick(3) < 0.5 ? 1 : -1), walk([at, next], 0.8));
      at = next;
      time += long + 3;
    }
    list.push(act("look", 2.4 + own(5), isRight ? 1 : -1), {
      ...walk([at, { x: to, foot: home.foot }], 8),
      gait: "gallop",
    });
    return {
      kind: "horse",
      seed: 3 * i + 2,
      wait: gap / 7.6,
      tall: isFoal ? 0.62 : 0.95 + 0.08 * own(6),
      ears: 1,
      script: makeScript(list, (speed) => (speed > 5 ? 3.6 : 1.6) * (isFoal ? 0.62 : 1)),
      isWild: true,
    };
  });
}

// She fills her can at the spout and carries it home. The full one pulls her to the side, and she goes slower.
function makeWater(random) {
  const spout = { x: 485, foot: 318 };
  const way = [{ x: 690, foot: 328 }, { x: 560, foot: 322 }, spout];
  const fills = between(19, 26, random(2));
  const list = [
    walk(way, 1.15),
    act("bendDown", fills, 1),
    act("hips", between(4, 7, random(3)), 1),
    act("shade", 4, -1),
    walk([...way].reverse(), 0.95),
  ];
  return [
    {
      name: "village woman",
      seed: 5,
      holds: { farHolds: { can: true } },
      script: makeScript(list, makeStep("old")),
    },
  ];
}

// A girl of the village with her kite in the afternoon. Her brother runs after it.
function makeKite(random) {
  const spot = { x: 268, foot: 306 };
  const start = { x: -30, foot: 303 };
  const long = between(170, 230, random(2));
  const girl = [
    walk([start, spot], 1.3),
    act("kite", long, 1),
    act("look", 2, 1),
    walk([spot, start], 1.2),
  ];
  const place = { x: 300, foot: 312 };
  const far = { x: 372, foot: 304 };
  const boy = [
    walk([{ ...start, foot: 306 }, place], 1.35),
    act("point", 6, 1),
    act("look", 12, 1),
    walk([place, far], 2.5, {}, true),
    act("wave", 3, -1),
    walk([far, place], 2.4, {}, true),
    act("crouch", 14, 1),
    act("sit", long * 0.42, 1),
    act("point", 4, 1),
    walk([place, { x: 226, foot: 311 }], 2.4, {}, true),
    act("look", 5, 1),
    walk(
      [
        { x: 226, foot: 311 },
        { ...start, foot: 306 },
      ],
      1.25,
    ),
  ];
  return [
    { name: "village girl", seed: 4, script: makeScript(girl, makeStep("girl")) },
    { name: "village boy", seed: 9, wait: 2.2, script: makeScript(boy, makeStep("boy")) },
  ];
}

function makePassers(random) {
  const way = [
    { x: -60, foot: 296 },
    { x: 330, foot: 316 },
    { x: 412, foot: 326 },
    { x: 700, foot: 331 },
  ];
  const isBack = random(2) < 0.5;
  const [first, last] = isBack
    ? [[...way].reverse().slice(0, 2), [...way].reverse().slice(1)]
    : [way.slice(0, 3), way.slice(2)];
  const talk = between(10, 20, random(3));
  const make = (name, seed, aside, isFirst) => ({
    name,
    seed,
    script: makeScript(
      [
        walk(first, 1.2, aside),
        act("look", 3, 1),
        act("talk", talk, isFirst ? 1 : -1, { pair: 4, isFirst }),
        act("photo", 8, isFirst ? 1 : -1),
        walk(last, 1.2, aside),
      ],
      makeStep("adult"),
    ),
  });
  return [
    make("couple man", 4, {}, true),
    make("couple woman", 8, { right: 0.8, nearer: -0.2 }, false),
  ];
}

// Somebody trots by, and on some days the horse drinks at the fountain.
function makeRider(random) {
  const isBack = random(2) < 0.5;
  const drinks = random(3) < 0.65;
  const stop = { x: 366, foot: 316 };
  const [from, to] = [
    { x: -80, foot: 299 },
    { x: 740, foot: 300 },
  ];
  const [first, last] = isBack ? [to, from] : [from, to];
  const aside = { x: 330, foot: 306 };
  const come = isBack ? [first, { x: 470, foot: 300 }, aside] : [first, aside];
  const way = drinks
    ? [
        walk(come, 3),
        walk([aside, stop], 1.2),
        act("drink", between(12, 20, random(4)), 1),
        act("look", 4, 1),
        walk([stop, aside], 1.1),
        walk([aside, last], 3),
      ]
    : [walk([first, last], 3.1)];
  const rider = { name: "steppe rider", seed: 6 };
  const script = makeScript(way, makeStride("horse"));
  return [{ kind: "horse", seed: 5, color: [0.86, 0.7, 0.6], rider, script }];
}

const isDay = ({ night }) => night < 0.3;
const isFair = ({ weather }) => weather.rain < 0.3 && weather.snow < 0.35 && !weather.isStormy;

export const VISITS = [
  {
    id: "flock",
    round: 1000,
    share: 0.85,
    isTime: (state) =>
      state.hasFlock &&
      state.clock > 6 &&
      state.clock < 19.5 &&
      isDay(state) &&
      state.weather.rain < 0.6 &&
      state.weather.snow < 0.4 &&
      !state.weather.isStormy &&
      (!state.isWhite || state.grazesInSnow),
    make: makeFlock,
  },
  {
    id: "horses",
    round: 720,
    offset: 400,
    share: 0.65,
    isTime: ({ weather }) => !weather.isStormy,
    make: makeHorses,
  },
  {
    id: "water",
    round: 300,
    offset: 60,
    share: 0.7,
    isTime: (state) =>
      state.hasFlock && isDay(state) && isFair(state) && state.clock > 6.5 && !state.isFrozen,
    make: makeWater,
  },
  {
    id: "kite",
    round: 420,
    offset: 130,
    share: 0.8,
    isTime: (state) =>
      state.hasFlock && isInHours(state.clock, [[14.6, 18.4]]) && isFair(state) && state.canFly,
    make: makeKite,
  },
  {
    // Where no village is, people only pass, or ride by.
    id: "road",
    round: 330,
    offset: 20,
    share: 0.6,
    isTime: (state) => isDay(state) && isFair(state),
    key: ({ hasFlock }) => hasFlock,
    make: (random, state) =>
      state.hasFlock || random(9) < 0.4 ? makeRider(random) : makePassers(random),
  },
];

export const makeSteppeVisitors = () => makeVisitors(VISITS, getRandom);
