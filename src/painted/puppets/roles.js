// What the visits of every view share: how long a step of each person is, a walk over some places, a herd that grazes.

import { makeFloorWay, moveAside } from "../whole/strolls.js";
import { makeScript } from "./script.js";

// A step in meters, at a normal walk.
const STEPS = { adult: 0.7, old: 0.52, girl: 0.55, boy: 0.48 };
export const makeStep = (who) => (speed, isRunning) =>
  STEPS[who] * (isRunning ? 1.45 : 0.62 + 0.3 * speed);

// A stride in meters, slow and in a trot.
const STRIDES = {
  sheep: [0.8, 1.3],
  goat: [0.8, 1.4],
  kangal: [1.05, 1.9],
  villageDog: [0.72, 1.35],
  cat: [0.42, 0.8],
  horse: [1.7, 2.9],
};
export const makeStride = (kind) => (speed) => STRIDES[kind][speed > 1.8 ? 1 : 0];

export const between = (from, to, share) => from + (to - from) * share;

// Gives { walk, act } for a floor: walk(places, speed, aside, isRunning) and act(name, seconds, side).
export function makeStages(horizon, eye) {
  const walk = (points, speed, aside = {}, isRunning = false) => ({
    way: makeFloorWay(moveAside(points, aside, horizon, eye), horizon, eye),
    speed,
    isRunning,
  });
  const act = (name, seconds, side, detail) => ({ act: name, seconds, side, detail });
  return { walk, act };
}

// One animal of a herd: it comes over some places, eats its way from tuft to tuft around the last one of them for so many
// seconds, and goes on. rests: from 0 to 1, how much of the time it lies in the shade. reach: how far it wanders, in units.
export function makeGrazer(
  random,
  { walk, act },
  { kind, come, go, stay, speed = 0.85, rests = 0, reach = [22, 3] },
) {
  const home = come.at(-1);
  const stages = [walk(come, speed)];
  const long = makeStride(kind);
  let at = home;
  let time = 0;
  const add = (stage) => {
    stages.push(stage);
    time += stage.act ? stage.seconds : stage.way.length / stage.speed + 1.5;
  };
  for (let i = 0; time < stay; i++) {
    const own = (n) => random(40 + i * 5 + n);
    if (own(0) < rests) {
      add(act("lie", between(45, 110, own(1))));
      continue;
    }
    add(own(0) > 0.92 ? act("look", between(4, 8, own(1))) : act("graze", between(11, 34, own(1))));
    const next = {
      x: home.x + reach[0] * (own(2) - 0.5) * 2,
      foot: home.foot + reach[1] * (own(3) - 0.5) * 2,
    };
    add(walk([at, next], 0.5 + 0.25 * own(4)));
    at = next;
  }
  stages.push(walk([at, ...go], speed));
  return makeScript(stages, long);
}

// The hour of a visit lies in one of the spans: [[from, to] ...].
export const isInHours = (clock, spans) => spans.some(([from, to]) => clock > from && clock < to);
