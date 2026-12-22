// What people do while they turn their backs to us: they look out over the water, sit on a bench and talk, or throw bread to the
// ducks. Each act changes the pose of person-back.js.

import { clamp, getNoise, getRandom, step } from "../engine/math.js";

const wander = (time, seed, every) => getNoise(time / every, seed) * 2 - 1;

// To the left, to the right, or straight ahead: another way every few seconds.
function lookAround(pose, { time, seed }, share) {
  const beat = 2.8 + 2.4 * getRandom(seed, 7);
  const chance = getRandom(Math.floor(time / beat), seed + 9);
  pose.head.look = chance < share ? -1 : chance > 1 - share ? 1 : 0;
}

const ACTS = {
  lookOut(pose, now) {
    lookAround(pose, now, 0.24);
    pose.head.tilt += 0.03 * wander(now.time, now.seed, 3);
  },
  // Two who sit next to each other. detail: { pair, isFirst, turns: -1 when the other one sits at the left }.
  bench(pose, now) {
    const { seconds, left, time, seed, tall, detail = {} } = now;
    const { pair = seed, isFirst = true, turns = 0 } = detail;
    const power = step(Math.min(seconds, left), 0, 1.1);
    pose.isSitting = power > 0.6;
    // The hip goes down to the seat, a hand under half of what it was.
    pose.hip += (0.29 * tall - pose.hip) * power;
    const breath = Math.sin(time * 1.7 + seed);
    pose.lean = 0.035 * wander(time, seed * 1.7, 6) * power + 0.02 * turns * power;
    pose.shift += 0.008 * tall * wander(time, seed + 3, 9);
    pose.hip += 0.0025 * tall * breath;
    const speaks = getNoise(time / 3.6, pair + 2);
    const talks = turns === 0 ? 0 : isFirst ? step(speaks, 0.45, 0.55) : step(speaks, 0.55, 0.45);
    if (turns === 0) {
      lookAround(pose, now, 0.2);
    } else {
      const listens = getRandom(Math.floor(time / 4.3), seed + 5) < 0.6;
      pose.head.look = talks > 0.5 || listens ? turns : 0;
    }
    pose.head.tilt += 0.05 * Math.sin(time * 3.1 + seed) * talks + 0.03 * wander(time, seed, 3.3);
    for (const [i, arm] of pose.arms.entries()) {
      arm.out = 0.16 + 0.05 * talks * Math.sin(time * 4.2 + i * 2);
      arm.bend = -0.2;
      arm.long = 0.72;
    }
  },
  // A hand goes into the bag, then the bread flies over the water.
  feed(pose, now) {
    lookAround(pose, now, 0.12);
    const share = getThrow(now.seconds);
    const [, right] = pose.arms;
    const up = step(share, 0.12, 0.45) * step(share, 1, 0.65);
    right.out = 0.07 + 0.75 * up;
    right.bend = -0.25 + 0.5 * up;
    right.long = 0.8 - 0.25 * up;
    pose.lean += 0.05 * up;
  },
};

// Somebody throws bread this often, in seconds, and the throw takes this long.
export const FEED = { every: 4.2, takes: 1.1 };
const getThrow = (seconds) => clamp((seconds % FEED.every) / FEED.takes);

export const isBackAct = (act) => act !== null && Object.hasOwn(ACTS, act ?? "");

export function applyBackAct(act, pose, now) {
  ACTS[act]?.(pose, now);
}
