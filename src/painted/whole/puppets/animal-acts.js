// What an animal does when it stops: it eats, looks up, flicks an ear, scratches itself, lies down, sits. Each act begins
// and ends softly.

import { getNoise, getRandom, step } from "../../engine/math.js";

const getPower = (seconds, left, soft) => step(Math.min(seconds, left), 0, soft);
const wander = (time, seed, every) => getNoise(time / every, seed) * 2 - 1;

// Every kind has a neck of its own. graze: how far the neck and the nose turn to reach the grass. sniff: to the ground next to
// its feet. lie: how the head rests when it lies.
const NECKS = {
  sheep: { graze: [1.95, 1.0] },
  goat: { graze: [1.95, 1.05] },
  kangal: { graze: [1.45, 0.75] },
  villageDog: { graze: [1.6, 0.85] },
  horse: { graze: [1.62, 0.85] },
  cow: { graze: [1.45, 0.7] },
  camel: { graze: [1.42, 0.8] },
  cat: { graze: [1.25, 0.7] },
};

// Breath, an ear that flicks, a tail that goes to and fro. wags: how much a dog likes what it sees.
export function live(pose, { time, seed, wags = 0.3, ears = 1 }) {
  const breath = Math.sin(time * 2.1 + seed);
  pose.frontDown += 0.35 * breath;
  pose.neck += 0.02 * breath + 0.06 * wander(time, seed, 3.7);
  const beat = 3.1 + 2 * getRandom(seed, 41);
  const flick = (time + seed) % beat;
  const isFlick = getRandom(Math.floor((time + seed) / beat), seed) > 0.4;
  if (isFlick && flick < 0.42) {
    pose.ear += ears * Math.sin((flick / 0.42) * Math.PI * 2);
  }
  pose.tail +=
    wags *
    0.42 *
    Math.sin(time * (4 + 9 * wags) + seed) *
    step(getNoise(time / 3.3, seed + 3), 0.3, 0.5);
}

const ACTS = {
  // The nose goes from tuft to tuft, bites, and now and then the head comes up and looks who is there.
  graze(pose, { kind, seconds, left, time, seed, alert = 0 }) {
    const beat = 9 + 8 * getRandom(seed, 51);
    const at = (time + seed * 3) % beat;
    const looks =
      getRandom(Math.floor((time + seed * 3) / beat), seed + 53) < 0.65
        ? step(at, 0, 0.8) * step(at, 3.4, 2.5)
        : 0;
    const power = getPower(seconds, left, 1) * (1 - Math.max(looks, alert));
    const [neck, nose] = NECKS[kind].graze;
    pose.neck += (neck + 0.09 * wander(time, seed + 55, 1.7)) * power;
    pose.nose +=
      (nose + 0.1 * Math.sin(time * 7.3 + seed) * step(getNoise(time / 1.9, seed), 0.35, 0.5)) *
      power;
    pose.frontDown += 2 * power;
    // With its head up it chews.
    pose.nose += 0.045 * Math.sin(time * 6.5) * looks;
  },
  drink(pose, { kind, seconds, left, time }) {
    const power = getPower(seconds, left, 1.1);
    const [neck, nose] = NECKS[kind].graze;
    pose.neck += neck * 0.72 * power;
    pose.nose += (nose * 0.8 + 0.03 * Math.sin(time * 5)) * power;
  },
  look(pose, { time, seed }) {
    pose.neck += -0.12 + 0.12 * wander(time, seed + 61, 2.6);
    pose.nose += 0.08 * wander(time, seed + 63, 3.1);
  },
  sniff(pose, { kind, seconds, left, time, seed }) {
    const power = getPower(seconds, left, 0.6);
    const [neck, nose] = NECKS[kind].graze;
    pose.neck += (neck * 0.95 + 0.12 * Math.sin(time * 3.7 + seed)) * power;
    pose.nose += nose * 0.6 * power;
  },
  lie(pose, { kind, seconds, left, time, seed }) {
    pose.lies = getPower(seconds, left, 2.2);
    // Now and then the head goes down to sleep.
    const sleeps =
      step(getNoise(time / 14, seed + 71), 0.5, 0.6) * step(Math.min(seconds, left), 4, 7);
    const isDog = kind === "kangal" || kind === "villageDog" || kind === "cat";
    pose.neck += (isDog ? 1.0 : 0.75) * sleeps + 0.1 * wander(time, seed + 73, 4);
    pose.nose += 0.25 * sleeps + 0.05 * Math.sin(time * 6.5) * (isDog ? 0 : 1 - sleeps);
  },
  sit(pose, { seconds, left, time, seed }) {
    pose.sits = getPower(seconds, left, 0.9);
    pose.neck += -0.1 * pose.sits + 0.14 * wander(time, seed + 81, 2.7);
  },
  // A cat that licks its paw and washes its face with it.
  wash(pose, { seconds, left, time, seed }) {
    const power = getPower(seconds, left, 0.8);
    pose.sits = power;
    const washes = step(getNoise(time / 3.1, seed + 91), 0.3, 0.45) * power;
    pose.paw = washes * (0.85 + 0.15 * Math.sin(time * 6));
    pose.neck += 0.32 * washes + 0.07 * Math.sin(time * 6) * washes;
    pose.nose += 0.3 * washes;
  },
  // Up on the hind legs, for the leaves of a tree.
  rear(pose, { seconds, left, time, seed }) {
    const power = getPower(seconds, left, 0.9);
    pose.rears = power;
    pose.neck += 0.1 * power + 0.12 * wander(time, seed + 95, 1.3);
    pose.nose += 0.08 * Math.sin(time * 7) * power;
  },
  // A hind foot goes up to the ear.
  scratch(pose, { seconds, left, time }) {
    const power = getPower(seconds, left, 0.5);
    pose.sits = getPower(seconds, left, 0.8) * 0.85;
    pose.neck += 0.35 * power;
    pose.nose += 0.3 * power + 0.05 * Math.sin(time * 26) * power;
    pose.ear += 0.5 * Math.sin(time * 26) * power;
  },
};

// Puts an act on the pose of an animal that stands. kind: its name in puppets.json.
export function applyAnimalAct(act, pose, now) {
  ACTS[act]?.(pose, now);
}
