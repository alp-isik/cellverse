// Who comes to the quay: an old sailor who mends his net on his bollard, a docker who looks after the ropes of the ship, a
// woman who takes a picture of it, and somebody with a fishing rod.

import { getRandom } from "../../engine/math.js";
import { between, makeStages, makeStep } from "../../whole/puppets/roles.js";
import { makeScript, makeVisitors } from "../../whole/puppets/script.js";
import { getCrowd } from "../../whole/strolls.js";
import { BOLLARD, CORNER, EDGE, EYE, FAR_EDGE, HORIZON, LEFT, QUAY, SEAT } from "./places.js";

const { walk, act } = makeStages(HORIZON, EYE);
const FROM_FAR = [CORNER, QUAY];
const TO_FAR = [QUAY, CORNER];

// He sits there for a good part of the day, but never still: he works, gets up, stretches, looks at the ship.
function makeSailor(random) {
  const stages = [walk([...FROM_FAR, FAR_EDGE, SEAT], 0.85)];
  for (let i = 0; i < 6; i++) {
    const own = (n) => random(20 + i * 4 + n);
    stages.push(act("mend", between(70, 115, own(0)), 1));
    if (i % 2 === 0) {
      stages.push(act("hips", between(6, 11, own(1)), 1), act("shade", between(4, 7, own(2)), 1));
    } else {
      const next = { x: SEAT.x - 16, foot: SEAT.foot + 3 };
      stages.push(
        act("look", 2, 1),
        walk([SEAT, next], 0.6),
        act("look", between(5, 9, own(3)), 1),
        walk([next, SEAT], 0.6),
      );
    }
  }
  stages.push(walk([SEAT, FAR_EDGE, ...TO_FAR], 0.85));
  return [{ name: "harbour sailor", seed: 4, script: makeScript(stages, makeStep("old")) }];
}

function makeDocker(random) {
  const isFromFar = random(2) < 0.6;
  const come = isFromFar ? [...FROM_FAR, EDGE, BOLLARD] : [LEFT, BOLLARD];
  const go = random(3) < 0.6 ? [BOLLARD, EDGE, ...TO_FAR] : [BOLLARD, LEFT];
  const script = [
    walk(come, 1.3),
    act("look", 2.5, 1),
    act("rope", between(10, 16, random(4)), 1),
    act("hips", between(5, 9, random(5)), 1),
    act("rope", between(5, 9, random(6)), 1),
    act("wave", 2.6, 1),
    act("look", 3, 1),
    walk(go, 1.3),
  ];
  return [{ name: "harbour docker", seed: 7, script: makeScript(script, makeStep("adult")) }];
}

function makeWoman(random, { isWet }) {
  const isFromFar = random(2) < 0.45;
  const come = isFromFar ? [...FROM_FAR, FAR_EDGE, EDGE] : [LEFT, EDGE];
  const go = random(3) < 0.5 ? [EDGE, LEFT] : [EDGE, FAR_EDGE, ...TO_FAR];
  const stay = isWet
    ? [act("look", between(6, 12, random(4)), 1)]
    : [
        act("look", between(5, 9, random(4)), 1),
        act("photo", between(8, 12, random(5)), 1),
        act("shade", between(4, 6, random(6)), 1),
        act("phone", between(6, 12, random(7)), 1),
        act("look", between(5, 12, random(8)), 1),
      ];
  const script = [walk(come, 1.2), ...stay, walk(go, 1.25)];
  const holds = isWet ? { umbrella: 0 } : {};
  return [{ name: "harbour woman", seed: 5, holds, script: makeScript(script, makeStep("adult")) }];
}

// A mother shows the big ship to her children. They run ahead, and she is glad that they stop before the edge.
function makeFamily(random) {
  const mother = { x: 262, foot: 286 };
  const [first, second] = [
    { x: 306, foot: 290 },
    { x: 292, foot: 279 },
  ];
  const stay = between(16, 26, random(4));
  const far = [FAR_EDGE, ...TO_FAR];
  const child = (name, who, spot, seed, wait, acts) => ({
    name,
    seed,
    wait,
    script: makeScript(
      [
        walk([LEFT, { x: 90, foot: 304 }], 1.35),
        walk([{ x: 90, foot: 304 }, spot], 2.5, {}, true),
        ...acts,
        walk([spot, ...far], 1.3),
      ],
      makeStep(who),
    ),
  });
  return [
    {
      name: "harbour woman",
      seed: 5,
      script: makeScript(
        [
          walk([LEFT, mother], 1.15),
          act("wave", 2.4, 1),
          act("look", stay * 0.5, 1),
          act("photo", 9, 1),
          act("look", stay * 0.5 - 6, 1),
          walk([mother, ...far], 1.15),
        ],
        makeStep("adult"),
      ),
    },
    child("family girl", "girl", second, 6, 0.6, [
      act("point", 5, 1),
      act("shade", 5, 1),
      act("look", stay - 1, 1),
    ]),
    child("family boy", "boy", first, 8, 1.4, [
      act("look", 4, 1),
      act("crouch", 9, 1),
      act("wave", 4, 1),
      act("look", stay - 8, 1),
    ]),
  ];
}

function makeAngler(random) {
  const spot = { x: 322, foot: 289 };
  const stages = [walk([LEFT, spot], 1.15)];
  for (let i = 0; i < 4; i++) {
    stages.push(
      act("fish", 48 + 24 * Math.floor(2 * random(4 + i)), 1),
      act("look", between(3, 6, random(9 + i)), 1),
    );
  }
  stages.push(walk([spot, LEFT], 1.15));
  return [
    {
      name: "harbour angler",
      seed: 9,
      holds: { rod: 0.9 },
      script: makeScript(stages, makeStep("adult")),
    },
  ];
}

const isBad = ({ weather }) => weather.isStormy || weather.rain > 0.7 || weather.snow > 0.6;
const isWet = ({ weather }) => weather.rain > 0.2;

export const VISITS = [
  {
    id: "sailor",
    round: 820,
    share: 0.9,
    isTime: (state) =>
      !isBad(state) &&
      !isWet(state) &&
      state.weather.snow < 0.3 &&
      state.clock > 7.8 &&
      state.clock < 18.6,
    make: makeSailor,
  },
  {
    // One place at the water, for one person: the docker at the ropes, or somebody who fishes.
    id: "rope",
    round: 400,
    offset: 120,
    share: ({ clock }) => 0.12 + 0.8 * getCrowd(clock),
    isTime: ({ weather }) => !weather.isStormy,
    key: (state) => isBad(state) || isWet(state) || state.clock < 7 || state.clock > 21,
    make: (random, state) => {
      const isForWork = isBad(state) || isWet(state) || state.clock < 7 || state.clock > 21;
      return isForWork || random(1.5) < 0.6 ? makeDocker(random) : makeAngler(random);
    },
  },
  {
    id: "woman",
    round: 260,
    offset: 30,
    share: (state) => (isWet(state) ? 0.5 : 0.85) * getCrowd(state.clock),
    isTime: (state) => !isBad(state),
    key: (state) => `${isWet(state)} ${state.clock > 9 && state.clock < 19}`,
    make: (random, state) => {
      const isForChildren = !isWet(state) && state.clock > 9 && state.clock < 19;
      return isForChildren && random(12) < 0.45
        ? makeFamily(random)
        : makeWoman(random, { isWet: isWet(state) });
    },
  },
];

export const makeHarbourVisitors = () => makeVisitors(VISITS, getRandom);
