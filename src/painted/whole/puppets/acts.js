// What people do when they stop: they look around, talk, take a picture, skim a stone, sit down. An act changes the pose of
// somebody who stands, and gives it back at its end, so nobody jumps from one picture to the next.

import { getNoise, getRandom, step } from "../../engine/math.js";
import { mixOf } from "./bones.js";

// How much of an act shows: it begins and ends softly.
const getPower = (seconds, left, soft = 0.55) => step(Math.min(seconds, left), 0, soft);

const aim = (arm, goal, power) => {
  arm.up = mixOf(arm.up, goal.up, power);
  arm.bend = mixOf(arm.bend, goal.bend, power);
  arm.hand = mixOf(arm.hand ?? 0, goal.hand ?? 0, power);
};

// A number that changes softly from one fixed random value to the next.
const wander = (seconds, seed, every) => getNoise(seconds / every, seed) * 2 - 1;

// Somebody who stands is never still: breath, the weight that goes from one leg to the other, the arms, the eyes.
export function stand(pose, { time, seed, tall }, power = 1) {
  const breath = Math.sin(time * 1.75 + seed);
  const weight = wander(time, seed * 3.7, 4.3) * 0.9 + 0.25 * Math.sin(time * 0.9 + seed);
  pose.hip[0] += 0.016 * tall * weight * power;
  pose.hip[1] += 0.004 * tall * (1 - Math.abs(weight)) * power;
  pose.lean += (0.006 * breath - 0.022 * weight) * power;
  pose.bend += (0.012 * breath + 0.02 * wander(time, seed * 1.9, 6)) * power;
  for (const [arm, own] of [
    [pose.armNear, 1],
    [pose.armFar, 2],
  ]) {
    arm.up += (0.05 * wander(time, seed + own * 11, 3.1) + 0.012 * breath) * power;
    arm.bend += 0.09 * (1 + wander(time, seed + own * 17, 3.7)) * power;
  }
  pose.head.down += 0.07 * wander(time, seed + 5, 2.9) * power;
}

// Where the eyes go: to the front, half to us, or away from us, a new way every few seconds. ways: how often each one comes.
export function lookAround(pose, { time, seed }, [toUs, away]) {
  const beat = 2.4 + 2.6 * getRandom(seed, 7);
  const slot = Math.floor(time / beat);
  const chance = getRandom(slot, seed + 9);
  pose.head.look = chance < toUs ? 1 : chance > 1 - away ? -1 : 0;
}

const lower = (pose, tall, { down, back, lean, feet = 0, heels = 0 }, power) => {
  pose.hip[1] = mixOf(pose.hip[1], -down * tall, power);
  pose.hip[0] += -back * tall * power;
  pose.lean = mixOf(pose.lean, lean, power);
  pose.near.x += feet * tall * power;
  pose.far.x += feet * 0.86 * tall * power;
  for (const [foot, share] of [
    [pose.near, 1],
    [pose.far, 0.7],
  ]) {
    foot.pitch -= heels * share * power;
    foot.y -= 0.045 * heels * share * tall * power;
  }
};

function sitOnChair(pose, { seconds, left, tall }) {
  const power = step(Math.min(seconds, left), 0, 1.3);
  const between = Math.sin(Math.PI * power);
  // The knees bend at a right angle, and the back comes against the chair.
  pose.hip[1] = mixOf(pose.hip[1], -0.305 * tall, power);
  pose.hip[0] += -0.21 * tall * power;
  pose.lean = mixOf(pose.lean, 0.1, power) + 0.4 * between;
}

// How high the hip of a rider is over the feet, as a share of the height.
export const RIDE_HIGH = 0.43;

// How long it takes from one stroke of the pole to the next, in seconds.
export const BEAT = 1.7;

// Each act: (pose, { seconds (since its start), left, time, seed, tall }). Gives what is in the hand, or nothing.
const ACTS = {
  look(pose, now) {
    lookAround(pose, now, [0.25, 0.2]);
  },
  hips(pose, now) {
    const power = getPower(now.seconds, now.left);
    aim(pose.armNear, { up: -0.62, bend: 1.55, hand: -0.2 }, power);
    lookAround(pose, now, [0.2, 0.3]);
  },
  shade(pose, now) {
    const power = getPower(now.seconds, now.left);
    aim(pose.armNear, { up: 1.75, bend: 1.72, hand: 0.35 }, power);
    pose.head.down -= 0.06 * power;
  },
  point(pose, now) {
    const power = getPower(now.seconds, now.left, 0.45);
    aim(pose.armNear, { up: 1.5 + 0.04 * Math.sin(now.time * 2.1), bend: 0.06 }, power);
    pose.lean += 0.03 * power;
    pose.head.look = now.seconds % 5 > 3.4 ? 1 : 0;
  },
  // Hands and head go with the words, and they rest while the other one talks.
  talk(pose, now) {
    const { time, seed } = now;
    const power = getPower(now.seconds, now.left);
    // Two who talk to each other share a number (detail.pair), and take turns.
    const { pair = seed, isFirst = true } = now.detail ?? {};
    const speaks = getNoise(time / 3.4, pair + 2);
    const talks = (isFirst ? step(speaks, 0.42, 0.56) : step(speaks, 0.56, 0.42)) * power;
    const hand = wander(time, seed + 21, 0.55);
    aim(
      pose.armNear,
      {
        up: 0.42 + 0.22 * hand,
        bend: 1.25 + 0.45 * wander(time, seed + 23, 0.42),
        hand: 0.3 * hand,
      },
      talks,
    );
    aim(
      pose.armFar,
      { up: 0.3 - 0.15 * hand, bend: 1.05 + 0.35 * wander(time, seed + 25, 0.5) },
      0.7 * talks,
    );
    pose.head.look = now.toUs ?? (getRandom(Math.floor(time / 2.6), seed) < 0.55 ? 1 : 0);
    pose.head.down += 0.09 * Math.sin(time * 3.1 + seed) * talks;
    pose.lean += 0.03 * hand * talks;
  },
  photo(pose, now) {
    const { seconds, left, time } = now;
    const power = getPower(seconds, left, 0.7);
    // First it is held up, then somebody looks at the picture.
    const checks = step(left, 4.2, 3.4) * step(left, 0.6, 1.4);
    const up = { up: 1.02 + 0.02 * Math.sin(time * 1.3), bend: 0.78 };
    const low = { up: 0.42, bend: 1.45 };
    const goal = { up: mixOf(up.up, low.up, checks), bend: mixOf(up.bend, low.bend, checks) };
    aim(pose.armNear, goal, power);
    aim(pose.armFar, { up: goal.up + 0.04, bend: goal.bend - 0.06 }, power * (1 - checks));
    pose.head.down += (0.42 * checks - 0.03) * power;
    return power > 0.5 ? { phone: 0.12 + 0.5 * checks } : null;
  },
  phone(pose, now) {
    const power = getPower(now.seconds, now.left, 0.7);
    aim(pose.armNear, { up: 0.42, bend: 1.5 + 0.03 * Math.sin(now.time * 5) }, power);
    pose.head.down += 0.4 * power;
    return power > 0.5 ? { phone: 0.6 } : null;
  },
  // To pick up a shell, to play in the sand, to pet a dog.
  crouch(pose, now) {
    const { seconds, left, tall, time } = now;
    const power = getPower(seconds, left, 0.9);
    lower(pose, tall, { down: 0.27, back: 0.07, lean: 0.62, heels: 0.6 }, power);
    const digs = Math.sin(time * 4.4 + now.seed) * step(getNoise(time / 2.3, now.seed), 0.35, 0.55);
    aim(pose.armNear, { up: 0.62 + 0.2 * digs, bend: 0.12 - 0.2 * digs }, power);
    aim(pose.armFar, { up: 0.95 - 0.1 * digs, bend: 0.2 }, power);
    pose.head.down += 0.3 * power;
  },
  sit(pose, now) {
    const { seconds, left, tall, time, seed } = now;
    const power = step(Math.min(seconds, left), 0, 1.5);
    // On the way down and up again the back goes to the front, and a hand goes to the ground.
    const between = Math.sin(Math.PI * power);
    lower(pose, tall, { down: 0.075, back: 0.2, lean: 0.24, feet: 0.05 }, power);
    pose.lean += 0.35 * between;
    pose.hip[1] = Math.min(pose.hip[1], -0.075 * tall);
    // Hands on the knees, or a hand on the ground behind the back.
    const leans = step(getNoise(time / 9, seed + 31), 0.5, 0.62);
    const rests = leans < 0.5;
    pose.hug = power * (1 - between);
    aim(
      pose.armNear,
      { up: -0.45, bend: 0.12, hand: -0.4 },
      Math.max(between * 0.8, leans * power),
    );
    pose.lean -= 0.3 * leans * power;
    pose.hugNear = 1 - leans;
    lookAround(pose, now, rests ? [0.3, 0.15] : [0.15, 0.2]);
  },
  // Down for a flat stone, a swing from the side, and a look at how often it jumps.
  skim(pose, now) {
    const { seconds, tall } = now;
    const picks = step(seconds, 0, 0.8) * step(seconds, 2, 1.3);
    lower(pose, tall, { down: 0.3, back: 0.08, lean: 0.7, heels: 0.5 }, picks);
    aim(pose.armNear, { up: 0.55, bend: 0.1 }, picks);
    pose.head.down += 0.35 * picks;
    const back = step(seconds, 2.4, 3) * step(seconds, 3.24, 3.1);
    const goes = step(seconds, 3.05, 3.24) * step(seconds, 4.6, 3.7);
    aim(pose.armNear, { up: -1.25, bend: 0.75 }, back);
    aim(pose.armFar, { up: 0.75, bend: 0.4 }, back);
    pose.lean += -0.16 * back + 0.3 * goes;
    pose.hip[1] += 0.05 * tall * Math.max(back, goes);
    pose.hip[0] += (0.07 * goes - 0.06 * back) * tall;
    aim(pose.armNear, { up: 1.55, bend: 0.12 }, goes);
    aim(pose.armFar, { up: -0.4, bend: 0.3 }, goes);
    const watches = step(seconds, 4.4, 5) * getPower(9, now.left);
    aim(pose.armNear, { up: -0.62, bend: 1.55 }, watches);
  },
  // On a chair, at a game with a friend: a hand goes to the board, somebody laughs, thinks, or drinks tea.
  play(pose, now) {
    const { seconds, left, tall, time, seed, detail } = now;
    sitOnChair(pose, now);
    const power = getPower(seconds, left, 1.6);
    const turn = Math.floor(time / 6.5) % 2 === (detail?.isFirst ? 0 : 1);
    const own = (time / 6.5) % 1;
    const moves = turn ? step(own, 0.08, 0.2) * step(own, 0.62, 0.5) : 0;
    const chance = getRandom(Math.floor(time / 13), seed);
    const drinks = !turn && chance > 0.6 ? step(own, 0.1, 0.25) * step(own, 0.75, 0.6) : 0;
    const laughs = chance < 0.3 ? step(own, 0.55, 0.65) * step(own, 1, 0.92) : 0;
    aim(pose.armNear, { up: 0.5, bend: 0.95 }, power);
    aim(pose.armFar, { up: 0.42, bend: 1.05 }, power);
    aim(pose.armNear, { up: 0.95 + 0.08 * Math.sin(time * 5), bend: 0.42 }, moves * power);
    aim(pose.armNear, { up: 0.62, bend: 1.98 }, drinks * power);
    pose.lean += (0.14 * moves - 0.2 * laughs + 0.03 * Math.sin(time * 9) * laughs) * power;
    pose.head.down += (0.26 * (1 - laughs) * (1 - drinks) - 0.22 * laughs) * power;
    pose.head.look = laughs > 0.5 && chance < 0.15 ? 1 : 0;
    pose.hip[0] += 0.004 * tall * laughs;
  },
  chair(pose, now) {
    sitOnChair(pose, now);
    const power = getPower(now.seconds, now.left, 1.6);
    aim(pose.armNear, { up: 0.45, bend: 0.85 }, power);
    aim(pose.armFar, { up: 0.4, bend: 0.95 }, power);
    lookAround(pose, now, [0.3, 0.15]);
  },
  // Olives fall when a long pole goes through the branches (see BEAT).
  beat(pose, now) {
    const power = getPower(now.seconds, now.left, 0.9);
    const beat = (now.seconds / BEAT) % 1;
    const down = step(beat, 0.5, 0.62) * step(beat, 1, 0.72);
    aim(pose.armNear, { up: 2.0 - 0.3 * down, bend: 0.3 + 0.12 * down }, power);
    aim(pose.armFar, { up: 1.35 - 0.25 * down, bend: 0.85 }, power);
    pose.lean += (-0.07 + 0.1 * down) * power;
    pose.head.down -= 0.42 * power;
    return { pole: (1.12 - 0.2 * down) * power + 0.3 * (1 - power) };
  },
  // Sitting, with a net on the knees: the needle goes in and out, and now and then he shakes it out and looks up.
  mend(pose, now) {
    const { time, seed, seconds, left } = now;
    sitOnChair(pose, now);
    const power = getPower(seconds, left, 1.6);
    const works = step(getNoise(time / 7, seed + 41), 0.24, 0.34);
    aim(pose.armFar, { up: 0.55, bend: 1.05 }, power);
    aim(
      pose.armNear,
      {
        up: 0.42 + 0.16 * Math.sin(time * 3.3) * works,
        bend: 1.2 + 0.42 * Math.sin(time * 3.3 + 0.8) * works,
      },
      power,
    );
    pose.head.down += (0.34 * works + 0.05 * Math.sin(time * 1.65)) * power;
    pose.lean += 0.12 * works * power;
    if (works < 0.4) {
      lookAround(pose, now, [0.4, 0.2]);
    }
    return power > 0.9 ? { net: true } : null;
  },
  // A rod over the water: a throw, a long wait with small pulls, and the line comes in.
  fish(pose, now) {
    const { seconds, left, time } = now;
    const power = getPower(seconds, left, 0.8);
    const round = seconds % 24;
    const back = step(round, 0.6, 1.3) * step(round, 1.62, 1.42);
    const reels = step(round, 19, 19.6) * step(round, 23.6, 23);
    const pulls = 0.05 * step(getNoise(time / 1.4, 3), 0.55, 0.7) * Math.sin(time * 8);
    aim(pose.armNear, { up: 0.72 - 0.9 * back + pulls, bend: 0.62 + 1.1 * back }, power);
    aim(
      pose.armFar,
      {
        up: 0.62 + 0.12 * Math.sin(time * 9) * reels,
        bend: 1.05 + 0.2 * Math.cos(time * 9) * reels,
      },
      power,
    );
    pose.lean -= 0.1 * back * power;
    pose.head.look = round > 6 && round < 9.5 ? 1 : 0;
    return { rod: 0.42 + 1.35 * back + pulls * 1.5 + 0.5 * (1 - power) };
  },
  // The rope at a bollard: a pull with the whole weight, and a look at the ship.
  rope(pose, now) {
    const { seconds, left, tall, time } = now;
    const power = getPower(seconds, left, 0.9);
    const pull = 0.5 + 0.5 * Math.sin(time * 1.9);
    lower(pose, tall, { down: 0.4, back: 0.1 + 0.06 * pull, lean: 0.72 - 0.3 * pull }, power);
    aim(pose.armNear, { up: 0.85 - 0.12 * pull, bend: 0.12 + 0.35 * pull }, power);
    aim(pose.armFar, { up: 0.95 - 0.12 * pull, bend: 0.16 + 0.35 * pull }, power);
  },
  // On a horse: the legs hang down at its sides, the hands hold the reins.
  ride(pose, now) {
    const { tall, time, isMoving } = now;
    pose.hip = [0, -RIDE_HIGH * tall];
    for (const foot of [pose.near, pose.far]) {
      Object.assign(foot, { x: 0.09 * tall, y: -0.075 * tall, pitch: 0.12 });
    }
    const bob = isMoving ? Math.sin(time * 9) : 0;
    pose.lean = 0.05 + 0.03 * bob;
    aim(pose.armNear, { up: 0.42 + 0.04 * bob, bend: 0.98 }, 1);
    aim(pose.armFar, { up: 0.46 + 0.04 * bob, bend: 0.98 }, 1);
    lookAround(pose, now, [0.25, 0.2]);
  },
  read(pose, now) {
    const power = getPower(now.seconds, now.left, 0.8);
    aim(pose.armNear, { up: 0.5, bend: 1.35 + 0.02 * Math.sin(now.time) }, power);
    aim(pose.armFar, { up: 0.7, bend: 1.1 }, power);
    pose.head.down += 0.3 * power;
    return power > 0.5 ? { newspaper: 0.5 } : null;
  },
  wave(pose, now) {
    const power = getPower(now.seconds, now.left, 0.4);
    aim(pose.armNear, { up: 2.65, bend: 0.35 + 0.4 * Math.sin(now.time * 7) }, power);
    pose.head.look = 1;
  },
  // Both hands on a long string, up in front.
  kite(pose, now) {
    const power = getPower(now.seconds, now.left, 0.8);
    const pull = 0.25 * wander(now.time, now.seed, 1.4);
    aim(pose.armNear, { up: 1.75 + pull, bend: 0.5 - pull }, power);
    aim(pose.armFar, { up: 1.55 - pull, bend: 0.75 + pull }, power);
    pose.lean -= (0.1 + 0.08 * pull) * power;
    pose.head.down -= 0.34 * power;
  },
  // On a stick, like a shepherd: both hands on its top.
  leanOnStick(pose, now) {
    const power = getPower(now.seconds, now.left, 0.9);
    aim(pose.armNear, { up: 0.62, bend: 1.0 }, power);
    aim(pose.armFar, { up: 0.55, bend: 1.12 }, power);
    pose.lean += 0.07 * power;
    lookAround(pose, now, [0.22, 0.25]);
    return { stick: -0.02 };
  },
  // At a spout or a well, or to lay something down.
  bendDown(pose, now) {
    const power = getPower(now.seconds, now.left, 1);
    lower(pose, now.tall, { down: 0.42, back: 0.1, lean: 1.05 }, power);
    aim(pose.armNear, { up: 0.25 + 0.05 * Math.sin(now.time * 1.7), bend: 0.12 }, power);
    aim(pose.armFar, { up: 0.4, bend: 0.1 }, power);
    pose.head.down += 0.1 * power;
  },
};

export const STONE_FLIES_AT = 3.2;

// Puts an act on the pose of somebody who stands. act: its name.
export function applyAct(act, pose, now) {
  return ACTS[act]?.(pose, now) ?? {};
}
