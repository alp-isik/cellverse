// Who comes to the terrace under the old olive tree: people of the village on the lane, children who play, the flock with its
// shepherd and a small dog, two friends at a game of backgammon, the harvest in late autumn, and a cat on the wall. They all
// come on a way that makes sense, and go home again.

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
import { getCrowd } from "../../whole/strolls.js";
import { EYE, GATE, HORIZON, LANE, LEFT, MEADOW, SHADE, TABLE, WALL } from "./places.js";

const stages = makeStages(HORIZON, EYE);
const { walk, act } = stages;
const DOWN = [...LANE, GATE];
const UP = [...DOWN].reverse();

const isDry = ({ weather }) => weather.rain < 0.2 && weather.snow < 0.25 && !weather.isStormy;

// Somebody goes down to the fields, or comes home, and now and then stops for the view.
function makeWalker(random, name, who, speed, seed, aside = {}) {
  const isHome = random(2) < 0.5;
  const stop = [
    act(random(4) < 0.5 ? "shade" : "hips", between(4, 7, random(5)), -1),
    act("look", between(3, 8, random(6)), 1),
  ];
  const way = isHome
    ? [walk([...LEFT].reverse().concat(GATE), speed, aside), ...stop, walk(UP, speed * 0.88, aside)]
    : [walk(DOWN, speed, aside), ...stop, walk([GATE, ...LEFT], speed, aside)];
  return { name, seed, script: makeScript(way, makeStep(who)) };
}

function makePair(random) {
  const talk = between(8, 16, random(7));
  const isHome = random(2) < 0.5;
  const make = (name, seed, aside, isFirst) => {
    const speed = 0.9;
    const stop = [
      act("look", 3, isFirst ? 1 : -1),
      act("talk", talk, isFirst ? 1 : -1, { pair: 3, isFirst }),
      act("look", 2, 1),
    ];
    const way = isHome
      ? [
          walk([...LEFT].reverse().concat(GATE), speed, aside),
          ...stop,
          walk(UP, speed * 0.9, aside),
        ]
      : [walk(DOWN, speed, aside), ...stop, walk([GATE, ...LEFT], speed, aside)];
    return { name, seed, script: makeScript(way, makeStep("old")) };
  };
  return [
    make("older man", 4, {}, true),
    make("older woman", 9, { right: 0.7, nearer: -0.15 }, false),
  ];
}

// They run down the last bend of the lane, look for flowers and stones, sit in the shade, and race each other home.
function makeChildren(random, { hasFlowers }) {
  const patch = { x: 392 + 30 * random(2), foot: 318 };
  const other = { x: 340, foot: 312 };
  const shade = { x: 436 + 14 * random(3), foot: 316 };
  const aside = { right: -0.8, nearer: -0.4 };
  const rest = between(16, 34, random(4));
  const girl = makeScript(
    [
      walk([...LANE, GATE], 1.45),
      walk([GATE, other], 1.2),
      act("look", 2, 1),
      walk([other, patch], 1.1),
      act("crouch", hasFlowers ? 11 : 6, 1),
      act("look", 2.4, 1),
      walk([patch, { x: patch.x + 22, foot: 322 }], 0.8),
      act("crouch", 8, 1),
      walk([{ x: patch.x + 22, foot: 322 }, shade], 1.1),
      act("sit", rest, -1),
      act("look", 1.5, -1),
      walk([shade, GATE], 2.4, {}, true),
      walk(UP, 1.35),
    ],
    makeStep("girl"),
  );
  const boy = makeScript(
    [
      walk([...LANE, GATE], 1.5, aside),
      walk([GATE, { x: 324, foot: 308 }], 2.5, aside, true),
      act("skim", 7, 1),
      act("look", 2, 1),
      walk(
        [
          { x: 324, foot: 308 },
          { x: 372, foot: 310 },
        ],
        2.3,
        aside,
        true,
      ),
      walk(
        [
          { x: 372, foot: 310 },
          { x: 330, foot: 306 },
        ],
        2.3,
        aside,
        true,
      ),
      act("skim", 7, 1),
      walk(
        [
          { x: 330, foot: 306 },
          { x: 404, foot: 320 },
        ],
        1.2,
        aside,
      ),
      act("crouch", rest * 0.8, 1),
      act("wave", 2.4, 1),
      walk([{ x: 404, foot: 320 }, GATE], 2.5, aside, true),
      walk(UP, 1.4, aside),
    ],
    makeStep("boy"),
  );
  return [
    { name: "village girl", seed: 5, script: girl },
    { name: "village boy", seed: 8, wait: 1.1, script: boy },
  ];
}

// The flock comes along the terrace, eats, and goes on the same way. At noon in summer it lies in the shade of the old tree.
function makeFlock(random, { isSiesta }) {
  const stay = between(960, 1080, random(2));
  const homes = isSiesta ? SHADE : MEADOW;
  const kinds = ["sheep", "sheep", "goat", "sheep", "sheep", "goat"];
  const flock = homes.map((home, i) => {
    const own = (n) => getRandom(random(3) * 1000 + i * 17, n);
    const start = { x: -60 - 14 * own(1), foot: Math.min(299, home.foot + 3 * own(2)) };
    // They go around the roots of the tree, and not through them.
    const way = isSiesta ? [start, { x: 300, foot: 303 }, home] : [start, home];
    const kind = kinds[i];
    return {
      kind,
      seed: i * 3 + 1,
      wait: i * 1.7 + 3 * own(3),
      tall: kind === "sheep" ? 0.94 + 0.12 * own(4) : 1,
      script: makeGrazer(own, stages, {
        kind,
        come: way,
        go: [...way].reverse().slice(1),
        stay: stay - i * 1.7,
        rests: isSiesta ? 0.75 : 0.04,
        reach: isSiesta ? [7, 1.5] : [26, 3],
      }),
    };
  });
  const guard = isSiesta ? { x: 366, foot: 310 } : { x: 232, foot: 296 };
  const other = isSiesta ? { x: 392, foot: 316 } : { x: 206, foot: 301 };
  const start = { x: -80, foot: 299 };
  const shepherd = [walk([start, guard], 0.95)];
  let time = 0;
  for (let i = 0; time < stay - 60; i++) {
    const own = (n) => random(20 + i * 4 + n);
    const [a, b] = i % 2 === 0 ? [guard, other] : [other, guard];
    const parts = [
      act("leanOnStick", between(18, 34, own(0)), own(3) < 0.75 ? -1 : 1),
      act("shade", between(4, 7, own(1)), -1),
      walk([a, b], 0.8),
      own(2) < 0.5
        ? act("sit", between(35, 60, own(3)), -1)
        : act("leanOnStick", between(14, 26, own(1)), 1),
      act("look", 3, -1),
    ];
    shepherd.push(...parts);
    time += parts.reduce((sum, part) => sum + (part.seconds ?? 3), 0);
  }
  const lastSpot = ((shepherd.length - 1) / 5) % 2 === 0 ? guard : other;
  shepherd.push(walk([lastSpot, start], 0.95));
  return [
    ...flock,
    { name: "village shepherd", seed: 6, wait: 12, script: makeScript(shepherd, makeStep("old")) },
    {
      kind: "villageDog",
      seed: 2,
      wait: 8,
      wags: 0.5,
      script: makeHerdDog(random, homes, guard, stay),
    },
  ];
}

// It never stays at one place for long: it looks at the sheep, runs around them, sits, scratches itself and lies down.
function makeHerdDog(random, homes, guard, stay) {
  const spots = [
    { x: guard.x - 26, foot: guard.foot + 5 },
    { x: Math.max(24, homes[0].x - 30), foot: homes[0].foot + 6 },
    { x: homes[2].x, foot: homes[2].foot + 9 },
    { x: guard.x + 24, foot: guard.foot + 6 },
  ];
  const list = [walk([{ x: -70, foot: 303 }, spots[0]], 1.3)];
  let at = spots[0];
  let time = 0;
  for (let i = 0; time < stay - 30; i++) {
    const own = (n) => random(70 + i * 3 + n);
    const does = ["sit", "sniff", "lie", "scratch"][Math.floor(own(0) * 4)];
    const seconds = { sit: 14, sniff: 5, lie: 38, scratch: 5 }[does] * between(0.7, 1.5, own(1));
    const next = spots[Math.floor(own(2) * spots.length)];
    list.push(act(does, seconds));
    time += seconds;
    if (next !== at) {
      list.push(walk([at, next], own(1) < 0.4 ? 2.6 : 1.1));
      time += 6;
      at = next;
    }
  }
  list.push(walk([at, { x: -70, foot: 303 }], 1.3));
  return makeScript(list, makeStride("villageDog"));
}

// Two old friends: they come down the lane with some minutes between them, sit down, play and talk, and go home.
function makeGame(random) {
  const long = between(330, 420, random(2));
  const left = { x: TABLE.x - 17.5, foot: TABLE.foot };
  const right = { x: TABLE.x + 17.5, foot: TABLE.foot };
  const before = { x: 440, foot: 318 };
  const make = (name, spot, side, seed, seconds, who, isFirst) => ({
    name,
    seed,
    script: makeScript(
      [
        walk([...LANE, GATE, before, { x: spot.x - 20, foot: 315 }, spot], 0.95, {}),
        act("play", seconds, side, { isFirst }),
        act("talk", 6, side, { pair: 5, isFirst }),
        walk([spot, { x: spot.x - 20, foot: 315 }, before, ...UP], 0.92, {}),
      ],
      makeStep(who),
    ),
  });
  const first = make("village man", left, 1, 7, long, "adult", true);
  const second = { ...make("village friend", right, -1, 5, long - 34, "adult", false), wait: 34 };
  return [first, second];
}

// She knocks the olives from the branches, he picks them up from the net and fills the crates.
function makeHarvest(random) {
  const spots = [
    { x: 384, foot: 303 },
    { x: 404, foot: 308 },
    { x: 372, foot: 312 },
  ];
  const crate = { x: 548, foot: 309 };
  const her = [walk([...DOWN, spots[0]], 1.1)];
  const him = [walk([...DOWN, { x: 440, foot: 320 }, { x: 470, foot: 317 }], 1.15)];
  let [at, his] = [spots[0], { x: 470, foot: 317 }];
  for (let i = 0; i < 11; i++) {
    const own = (n) => random(20 + i * 5 + n);
    const next = spots[(i + 1) % spots.length];
    her.push(
      act("beat", between(20, 32, own(0)), 1),
      act(own(1) < 0.5 ? "hips" : "shade", between(4, 8, own(2)), 1),
      walk([at, next], 0.8),
    );
    at = next;
    const spot = { x: 420 + 66 * own(3), foot: 314 + 4 * own(4) };
    him.push(
      act("crouch", between(13, 22, own(1)), i % 2 ? 1 : -1),
      walk([his, { x: 510, foot: 318 }, crate], 1),
      act("crouch", 3.5, 1),
      act("hips", 3, -1),
      walk([crate, { x: 510, foot: 318 }, spot], 1),
    );
    his = spot;
  }
  her.push(act("look", 2, 1), walk([at, ...UP], 1.05));
  him.push(act("look", 2, 1), walk([his, { x: 440, foot: 320 }, ...UP], 1.1));
  return [
    { name: "village woman", seed: 9, script: makeScript(her, makeStep("old")) },
    { name: "village man", seed: 4, wait: 5, script: makeScript(him, makeStep("adult")) },
  ];
}

// It walks along the top of the wall, picks a warm stone, washes itself, sleeps, and goes on.
function makeCat(random, { clock }) {
  const { up, from, spots } = random(2) < 0.5 ? WALL.left : WALL.right;
  const [spot, second] = random(3) < 0.5 ? spots : [...spots].reverse();
  const on = (x) => ({ x, foot: WALL.foot });
  const isNoon = clock > 11 && clock < 17;
  const side = from < 0 ? 1 : -1;
  const list = [
    walk([on(from), on(spot)], 0.55),
    act("look", 4),
    act("sit", between(8, 20, random(4))),
    act("wash", between(12, 26, random(5))),
    act("lie", between(isNoon ? 70 : 25, isNoon ? 130 : 60, random(6))),
    act("sit", 6),
    walk([on(spot), on(second)], 0.5),
    act("sit", between(12, 30, random(7)), -side),
    act("wash", between(6, 14, random(8))),
    walk([on(second), on(from)], 0.6),
  ];
  return [{ kind: "cat", seed: 3, up, script: makeScript(list, makeStride("cat")) }];
}

// A goat of the village on the far side of the wall, that stretches up to the leaves.
function makeClimber(random) {
  const tree = { x: 577, foot: 239 };
  const list = [walk([{ x: 672, foot: 241 }, tree], 0.8), act("look", 3, -1)];
  for (let i = 0; i < 3; i++) {
    list.push(
      act("rear", between(9, 18, random(10 + i)), -1),
      act("graze", between(7, 14, random(14 + i)), -1),
    );
  }
  list.push(walk([tree, { x: 672, foot: 241 }], 0.8));
  return [{ kind: "goat", seed: 7, wade: 0.05, script: makeScript(list, makeStride("goat")) }];
}

const FLOCK_HOURS = {
  hot: [
    [6.4, 10.3],
    [17.4, 20.2],
  ],
  cool: [[9, 16]],
};
const SIESTA = [[12.2, 16.4]];
const HARVEST_HOURS = [
  [7.8, 11.7],
  [12.8, 16.1],
];
const GAME_HOURS = [
  [9.8, 12.2],
  [16.6, 20],
];

export const VISITS = [
  {
    id: "flock",
    round: 1280,
    share: 0.8,
    isTime: (state) =>
      isDry(state) &&
      !state.isWhite &&
      isInHours(state.clock, state.isHot ? [...FLOCK_HOURS.hot, ...SIESTA] : FLOCK_HOURS.cool) &&
      !(state.isHarvest && state.isHot),
    key: ({ isHot, clock }) => isHot && isInHours(clock, SIESTA),
    make: (random, state) =>
      makeFlock(random, { isSiesta: state.isHot && isInHours(state.clock, SIESTA) }),
  },
  {
    // The two men at the table and the two at the harvest are the same people of the village.
    id: "work",
    round: 640,
    offset: 200,
    share: 0.9,
    isTime: (state) =>
      isDry(state) &&
      isInHours(state.clock, state.isHarvest ? HARVEST_HOURS : GAME_HOURS) &&
      (state.isHarvest || state.isMild),
    key: ({ isHarvest }) => isHarvest,
    make: (random, { isHarvest }) => (isHarvest ? makeHarvest(random) : makeGame(random)),
  },
  {
    id: "children",
    round: 420,
    offset: 90,
    share: 0.7,
    isTime: (state) =>
      isDry(state) &&
      state.clock > 9 &&
      state.clock < 19.4 &&
      !state.isCold &&
      !(state.isHot && isInHours(state.clock, SIESTA)),
    key: ({ hasFlowers }) => hasFlowers,
    make: makeChildren,
  },
  {
    id: "lane",
    round: 330,
    offset: 40,
    share: ({ clock, weather }) => 0.85 * getCrowd(clock) * (weather.rain > 0.2 ? 0.4 : 1),
    isTime: ({ weather, clock }) => !weather.isStormy && clock > 5.5 && clock < 23,
    key: ({ hasOldMan, isHarvest }) => `${hasOldMan} ${isHarvest}`,
    make: (random, { isHarvest, hasOldMan }) => {
      if (!hasOldMan && random(9) < 0.5) {
        return makePair(random);
      }
      return isHarvest
        ? [makeWalker(random, "village friend", "adult", 1.2, 5)]
        : [makeWalker(random, "village woman", "old", 1.05, 5)];
    },
  },
  {
    id: "cat",
    round: 460,
    share: 0.85,
    isTime: ({ weather }) => weather.rain < 0.1 && weather.snow < 0.1 && !weather.isStormy,
    make: makeCat,
  },
  {
    id: "climber",
    round: 380,
    offset: 150,
    share: 0.6,
    isTime: (state) => isDry(state) && state.clock > 7 && state.clock < 19.5 && !state.isWhite,
    make: makeClimber,
  },
];

export const makeHillVisitors = () => makeVisitors(VISITS, getRandom);
