// Who comes to the beach, and what for: a couple that walks along the water and sits down, a father with his 2 children, an old
// couple on its slow round, and somebody who throws a ball for the dog. Everybody comes over the sand from the right or around
// the headland, and leaves the same way.

import { getRandom } from "../../engine/math.js";
import { makeScript, makeVisitors } from "../../whole/puppets/script.js";
import { getCrowd, makeFloorWay, moveAside } from "../../whole/strolls.js";
import { EYE, HORIZON } from "./places.js";

// The way in from the right edge to the water, the way along the water, and the far end of the beach at the headland.
const RIGHT = { x: 700, foot: 303 };
const PATH = { x: 560, foot: 293 };
const WATER = { x: 500, foot: 283 };
const WET = { x: 512, foot: 270 };
// Where the sand stays dry.
const DRY = { x: 560, foot: 263 };
// They go behind the rocks at the end of the beach.
const FAR = [
  { x: 516, foot: 240 },
  { x: 496, foot: 229.5 },
  { x: 470, foot: 223 },
  { x: 440, foot: 219 },
  { x: 405, foot: 214.8 },
  { x: 366, foot: 212.4 },
];

const STEPS = { adult: 0.7, old: 0.52, girl: 0.55, boy: 0.48 };
const makeStep = (who) => (speed, isRunning) =>
  STEPS[who] * (isRunning ? 1.45 : 0.62 + 0.3 * speed);
const DOG_STRIDE = (speed) => (speed > 2 ? 1.35 : 0.72);

// A walk over some places, for somebody who walks beside the others.
const walk = (points, speed, aside = {}, isRunning = false) => ({
  way: makeFloorWay(moveAside(points, aside, HORIZON, EYE), HORIZON, EYE),
  speed,
  isRunning,
});
const act = (name, seconds, side) => ({ act: name, seconds, side });
const between = (from, to, share) => from + (to - from) * share;

function makeCouple(random, { isCold }) {
  const her = { right: -0.78, nearer: 0.24 };
  const isHome = random(2) < 0.5;
  const rests = !isCold && random(3) < 0.75;
  const longs = [between(9, 15, random(4)), between(26, 55, random(5)), between(8, 14, random(6))];
  const home = isHome ? [DRY, PATH, RIGHT] : [DRY, ...FAR];
  const make = (aside, acts, name, seed) => ({
    name,
    seed,
    script: makeScript(
      [
        walk([RIGHT, PATH, WATER], 1.25, aside),
        ...acts[0],
        walk([WATER, WET, DRY], 1, aside),
        ...acts[1],
        walk(home, 1.25, aside),
      ],
      makeStep("adult"),
    ),
  });
  const skims = !isCold && random(7) < 0.6;
  return [
    make(
      {},
      [
        [
          act("look", 2, -1),
          act("hips", longs[0] - 2, -1),
          skims ? act("skim", 8.5, -1) : act("point", 6, -1),
          act("talk", longs[2], -1),
        ],
        rests ? [act("sit", longs[1], -1), act("shade", 5, -1)] : [act("look", 9, -1)],
      ],
      "couple man",
      3 + random(8),
    ),
    make(
      her,
      [
        [
          act("shade", 5, -1),
          act("talk", longs[0] - 5 + 1.6, 1),
          skims ? act("look", 8, -1) : act("look", 6, -1),
          act("talk", longs[2] - 1, 1),
        ],
        rests
          ? [act("look", 1.4, -1), act("sit", longs[1] - 1, -1), act("look", 3, -1)]
          : [act("photo", 9, -1)],
      ],
      "couple woman",
      11 + random(9),
    ),
  ];
}

function makeFamily(random, { isCold, canFly }) {
  const spot = { x: 580, foot: 294 };
  const dig = { x: 512, foot: 290 };
  const wet = { x: 462, foot: 286 };
  const kite = { x: 548, foot: 264 };
  const stay = between(60, 105, random(2));
  const flies = canFly && random(3) < 0.7;
  const dad = {
    name: "family dad",
    seed: 5 + random(4),
    script: makeScript(
      [
        walk([RIGHT, spot], 1.15),
        act("hips", 11, -1),
        act("look", stay * 0.3, -1),
        act("phone", 9, -1),
        act("hips", stay * 0.35, -1),
        act("photo", 8, -1),
        act("look", 6, -1),
        act("wave", 3.2, -1),
        act("look", 6, -1),
        walk([spot, RIGHT], 1.1),
      ],
      makeStep("adult"),
    ),
  };
  // He runs down to the water, away from the wave, and digs in the wet sand.
  const boy = {
    name: "family boy",
    wait: 1.6,
    seed: 8 + random(5),
    script: makeScript(
      [
        walk([RIGHT, { x: 630, foot: 298 }], 1.2, { nearer: 0.5 }),
        walk([{ x: 630, foot: 298 }, dig], 2.7, { nearer: 0.5 }, true),
        act("look", 2.5, -1),
        act("crouch", stay * 0.34, -1),
        walk([dig, wet], 1.3, { nearer: 0.5 }),
        act("look", 1.6, -1),
        walk([wet, dig], 2.9, { nearer: 0.5 }, true),
        act("look", 1.5, -1),
        walk([dig, wet], 2.5, { nearer: 0.5 }, true),
        act("skim", 7, -1),
        walk([wet, dig], 1.2, { nearer: 0.5 }),
        act("crouch", stay * 0.3, -1),
        walk([dig, spot], 2.4, { nearer: 0.6 }, true),
        act("look", 1.2, 1),
        walk([spot, RIGHT], 1.25, { nearer: 0.6 }),
      ],
      makeStep("boy"),
    ),
  };
  const shells = { x: 520, foot: 277 };
  const plays = flies
    ? [
        walk([RIGHT, PATH, kite], 1.35, { nearer: -0.3 }),
        act("kite", stay + 14, -1),
        walk([kite, PATH, RIGHT], 1.3, { nearer: -0.3 }),
      ]
    : [
        walk([RIGHT, PATH, shells], 1.35, { nearer: -0.3 }),
        act("crouch", 7, -1),
        act("look", 3, -1),
        walk([shells, { x: 540, foot: 271 }], 0.9, { nearer: -0.3 }),
        act("crouch", 9, 1),
        act("phone", 4, 1),
        walk([{ x: 540, foot: 271 }, shells], 0.9, { nearer: -0.3 }),
        act("sit", stay * 0.5, -1),
        act("look", 2, -1),
        walk([shells, PATH, RIGHT], 1.3, { nearer: -0.3 }),
      ];
  const girl = {
    name: "family girl",
    wait: 0.8,
    seed: 6 + random(6),
    script: makeScript(
      isCold && !flies
        ? [
            walk([RIGHT, PATH, shells], 1.3, { nearer: -0.3 }),
            act("look", 6, -1),
            act("crouch", 10, -1),
            act("look", stay * 0.5, -1),
            walk([shells, PATH, RIGHT], 1.25, { nearer: -0.3 }),
          ]
        : plays,
      makeStep("girl"),
    ),
  };
  return [dad, girl, boy];
}

// They come around the headland, slowly, look at the sea, and go home over the dry sand.
function makeOldCouple(random) {
  const isBack = random(2) < 0.5;
  const way = [...FAR].reverse().concat([WET]);
  const spot = way.at(-1);
  const out = [spot, { x: 600, foot: 296 }, RIGHT];
  const [come, go] = isBack ? [[...out].reverse(), [...way].reverse()] : [way, out];
  const talk = between(14, 26, random(3));
  const make = (name, aside, acts, seed) => ({
    name,
    seed,
    script: makeScript([walk(come, 0.92, aside), ...acts, walk(go, 0.92, aside)], makeStep("old")),
  });
  return [
    make(
      "older man",
      {},
      [act("look", 5, -1), act("talk", talk, -1), act("point", 5, -1), act("look", 6, -1)],
      4 + random(4),
    ),
    make(
      "older woman",
      { right: 0.6, nearer: -0.2 },
      [act("look", 6, -1), act("talk", talk - 2, -1), act("shade", 6, -1), act("look", 5, -1)],
      9 + random(5),
    ),
  ];
}

const THROW = 5.6;
const FLIES = 1.3;

// He throws, the dog runs after the ball and brings it back, some times.
function makeDogRound(random, { isCold }) {
  const spot = { x: 566, foot: 298 };
  const goals = [0, 1, 2].map((i) => ({
    x: 446 + 24 * random(10 + i),
    foot: 268 + 14 * random(13 + i),
  }));
  const heel = { x: 536, foot: 300 };
  const times = random(3) < 0.5 ? 2 : 3;
  const rounds = goals.slice(0, times);
  const man = [walk([RIGHT, spot], 1.3)];
  const dog = [walk([RIGHT, heel], 1.35)];
  const balls = [];
  let time = makeScript(man, makeStep("adult")).seconds;
  dog.push(act("sit", Math.max(1, time - makeScript(dog, DOG_STRIDE).seconds + THROW - 0.4), -1));
  for (const [i, goal] of rounds.entries()) {
    const run = walk([heel, goal], 4.1);
    const back = walk([goal, heel], 2.6);
    const away = makeScript([run], DOG_STRIDE).seconds;
    const home = makeScript([back], DOG_STRIDE).seconds;
    // The ball flies from the hand, jumps and rolls, and waits for the dog.
    balls.push({
      from: time + 3.2,
      lands: time + 3.2 + FLIES,
      taken: time + THROW + away + 0.5,
      back: time + THROW + away + 0.7 + home + 1,
      goal,
    });
    const wait = away + home + 2.2;
    man.push(
      act("skim", THROW + 1, -1),
      act(i % 2 ? "look" : "hips", wait, -1),
      act("crouch", 2.4, -1),
    );
    const next = THROW + 1 + wait + 2.4;
    dog.push(run, act("sniff", 1.1, -1), back, act("look", 1.6, 1));
    const spent = away + home + 3.8;
    dog.push(act(i === times - 1 ? "scratch" : "sit", next - spent, -1));
    time += next;
  }
  man.push(walk([spot, WATER, WET, ...FAR], 1.35));
  dog.push(
    walk([heel, { x: 486, foot: 283 }], 2.4),
    act("sniff", 3, -1),
    walk([{ x: 486, foot: 283 }, WET, ...FAR], 1.4),
  );
  return [
    {
      name: "dog owner",
      seed: 7 + random(5),
      script: makeScript(man, makeStep("adult")),
      isCold,
    },
    { kind: "villageDog", seed: 3, wags: 0.8, script: makeScript(dog, DOG_STRIDE), balls },
    { balls, from: spot, script: { at: (seconds) => ({ seconds, x: spot.x, foot: spot.foot }) } },
  ];
}

const isDry = ({ weather }) => weather.rain < 0.25 && weather.snow < 0.3 && !weather.isStormy;
const isMild = ({ isCold, weather }) => !isCold && weather.wind < 1.6 && weather.fog < 0.5;
// The dog has to go out in every weather but a storm.
const goesOut = ({ weather, clock }) =>
  !weather.isStormy && weather.rain < 0.6 && weather.snow < 0.7 && clock > 6 && clock < 23;

export const VISITS = [
  {
    id: "couple",
    round: 230,
    share: (state) => getCrowd(state.clock) * (isMild(state) ? 0.92 : 0.5),
    isTime: isDry,
    key: ({ isCold }) => isCold,
    make: makeCouple,
  },
  // A family or somebody with a dog: the same painted man is the father and the owner of the dog.
  {
    id: "play",
    round: 240,
    offset: 130,
    share: (state) => (isMild(state) ? 0.9 : 0.6) * (0.25 + 0.75 * getCrowd(state.clock)),
    isTime: goesOut,
    key: ({ isCold, canFly }) => `${isCold} ${canFly}`,
    make: (random, state) => {
      const isForFamily = isDry(state) && isMild(state) && state.clock > 8 && state.clock < 19.5;
      return isForFamily && random(30) < 0.62
        ? makeFamily(random, state)
        : makeDogRound(random, state);
    },
  },
  {
    id: "older",
    round: 320,
    offset: 90,
    share: ({ clock }) => (clock > 7.5 && clock < 21 ? 0.75 : 0),
    isTime: (state) => isDry(state) && state.weather.fog < 0.7,
    make: makeOldCouple,
  },
];

export const makeBeachVisitors = () => makeVisitors(VISITS, getRandom);
