// The poses of a bird, and how one grows out of the other. A pose is { yaw, pitch, bank, neck, head, reachOut, turnHead, wings: { flap (1
// is nearly straight up), tip (how much further the hand goes), fold (1 is closed), sweep, twist, lift }, tail: { open, tilt, wag } }.

import { clamp, getNoise, getRandom, step } from "../engine/math.js";
import { mixOf } from "../puppets/bones.js";

const TURN = 2 * Math.PI;
// In seconds for a gull: when it starts to brake before its feet are down, and how long it takes until it stands with its
// wings closed. Before a jump it needs a moment too.
export const BRAKES = 1.6;
export const SETTLES = 2.6;
export const CROUCHES = 0.8;

export function mixPose(a, b, share) {
  if (share <= 0) {
    return a;
  }
  if (share >= 1) {
    return b;
  }
  const mixed = {};
  for (const [key, value] of Object.entries(a)) {
    mixed[key] =
      typeof value === "object" ? mixPose(value, b[key], share) : mixOf(value, b[key], share);
  }
  return mixed;
}

// As it is painted: it stands, and its wings are closed. trunk: how far its body is tilted then.
export const getStanding = (trunk) => ({
  pitch: trunk,
  bank: 0,
  neck: 0,
  head: 0,
  reachOut: 0,
  turnHead: 0,
  wings: { flap: -0.6, tip: 0, fold: 1, sweep: 0, twist: 0, lift: 0 },
  tail: { open: 0, tilt: 0, wag: 0 },
});

// One beat: down with a wide wing, the tips after the arms, and up with a hand that is half closed. power: 0 is a glide.
function getBeat({ swing, arch }, phase, power) {
  const share = phase - Math.floor(phase);
  // The way down takes a bit longer.
  const turn =
    share < 0.55 ? (share / 0.55) * Math.PI : Math.PI + ((share - 0.55) / 0.45) * Math.PI;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return {
    flap: arch[0] + swing * power * c + 0.08 * power,
    tip: arch[1] * (1 - 0.6 * power) + 0.62 * swing * power * s,
    fold: 0.3 * power * Math.max(0, -s),
    sweep: 0.08 - 0.12 * power * s,
    twist: power * (s > 0 ? -0.12 : 0.22) * Math.abs(s) + 0.04,
    lift: 0,
  };
}

// In the air. flight: what at of flight.js gives, with its times: age (since its feet left the ground) and left (until they are down
// again). Gives the pose, and rise: how far the beat lifts it, as a share of its span.
export function getFlying(kind, { age, left, climb, slow, bank, seed }) {
  const { tempo, beat, glides, bounds = false, fly } = kind;
  const brakes = BRAKES * tempo;
  // After the jump and before the landing it beats faster. The beat never jumps: it is counted from the jump on.
  const phase =
    beat *
    (age + 0.25 * Math.min(age, 1.4 * tempo) + 0.3 * Math.max(0, brakes - Math.max(0, left)));
  const jump = 1 - step(age, 0.9 * tempo, 2.4 * tempo);
  const braking = step(left, brakes, 0.55 * brakes);
  // It beats its wings when it climbs, when it is slow, and now and then to keep its height.
  const wish = getNoise(age / 2.7, seed) + 1.1 * climb + 0.5 * slow;
  let power = glides === 0 ? 0.86 : step(wish, glides - 0.1, glides + 0.16);
  // It comes in on a glide.
  power *= 1 - step(left, 2.6 * brakes, 1.8 * brakes) * (1 - braking);
  power = Math.max(power, 1.25 * jump, 1.15 * braking);
  const wings = getBeat(kind, phase, power);
  if (bounds && jump + braking < 0.5) {
    const isResting = getNoise(age * 1.9, seed) > 0.52 ? 1 : 0;
    const closed = isResting * step(getNoise(age * 1.9, seed), 0.52, 0.58);
    wings.fold = Math.max(wings.fold, 0.97 * closed);
  }
  const path = 0.06 + 0.8 * Math.max(-0.5, Math.min(0.7, climb));
  const flare = step(left, brakes, 0.3 * brakes) * kind.flare;
  const pitch = mixOf(path, 0.5, 0.8 * jump) * (1 - flare) + flare;
  // Against the air, the wings beat forward and back, and not only up and down.
  const against = Math.max(braking, 0.6 * jump);
  wings.sweep += against * (-0.2 - 0.3 * Math.sin(TURN * phase));
  wings.twist -= 0.55 * pitch * against;
  return {
    pose: {
      pitch,
      bank,
      // The head stays level and calm.
      neck: fly.neck + 0.35 * pitch,
      head: fly.head - pitch,
      reachOut: fly.reachOut,
      turnHead: 0,
      wings,
      tail: {
        open: Math.max(0.3, braking, 0.7 * jump),
        tilt: 0.55 * braking - 0.1 * climb,
        wag: 0,
      },
    },
    rise: -0.045 * power * Math.cos(TURN * phase - 0.5),
    // How far its legs are stretched forward to the ground, or still back to where it came from.
    legs: step(left, 1.1 * brakes, 0.45 * brakes),
    push: 1 - step(age, 0.1 * tempo, 0.9 * tempo),
  };
}

// Its feet are down. w: seconds since then, as for a gull. from: the last pose in the air. crouch: how deep its knees are bent.
export function getSettling(kind, standing, from, w, time) {
  const swing = Math.exp(-3.4 * w) * Math.cos(6.5 * w);
  const shake = step(w, 1.6, 1.75) * (1 - step(w, 2.1, 2.35));
  const tremble = Math.sin((time * 58) / Math.sqrt(kind.tempo));
  const fold = 0.12 + 0.5 * step(w, 0.45, 0.85) + 0.38 * step(w, 0.95, 1.4);
  const rest = step(w, 0.3, 1.3);
  const pose = {
    pitch: standing.pitch + (from.pitch - standing.pitch) * swing,
    bank: 0.055 * shake * tremble,
    neck: mixOf(from.neck, 0, rest),
    head: mixOf(from.head, 0, rest) - 0.4 * shake * 0.3 * tremble,
    reachOut: mixOf(from.reachOut, 0, rest),
    turnHead: 0,
    wings: {
      // They stay up for a moment, to keep the balance.
      flap: mixOf(from.wings.flap, 0.72, step(w, 0, 0.3)) * (1 - 0.3 * step(w, 0.45, 0.9)),
      tip: mixOf(from.wings.tip, 0.16, step(w, 0, 0.3)),
      fold: Math.max(fold - 0.05 * shake * (0.5 + 0.5 * tremble), from.wings.fold * (1 - rest)),
      sweep: mixOf(from.wings.sweep, 0.05, step(w, 0, 0.3)),
      twist: mixOf(from.wings.twist, 0, step(w, 0, 0.4)),
      lift: 0,
    },
    tail: {
      open: 1 - step(w, 0.5, 1.2) + 0.35 * shake,
      tilt: 0.5 * (1 - step(w, 0, 0.7)),
      wag: 0.16 * shake * tremble,
    },
  };
  return { pose, crouch: 0.42 * Math.sin(Math.PI * step(w, 0, 0.42)) };
}

// Just before it jumps: it bends down, opens its wings, and stretches its legs. w goes from -CROUCHES to 0.
export function getCrouching(kind, standing, w) {
  const down = step(w, -CROUCHES, -0.32);
  const up = step(w, -0.24, 0);
  const pose = {
    ...standing,
    pitch: standing.pitch - 0.16 * down + (0.5 - standing.pitch + 0.16) * up,
    neck: kind.fly.neck * (0.25 * down + 0.45 * up),
    head: kind.fly.head * 0.7 * up - 0.3 * up,
    reachOut: kind.fly.reachOut * 0.7 * up,
    wings: {
      flap: mixOf(-0.6, 0.95, step(w, -0.42, 0)),
      tip: 0.1 * up,
      fold: 1 - 0.95 * step(w, -0.45, -0.04),
      sweep: 0,
      twist: 0.1,
      lift: 0,
    },
    tail: { open: 0.7 * up, tilt: 0.2 * up, wag: 0 },
  };
  return { pose, crouch: 0.5 * down - 0.66 * up };
}

// What it does while it rests: it looks around, puts its feathers in order, or sleeps. turns: how long it looks one way.
export function getResting(standing, { time, seed, isAsleep }) {
  const breath = 0.014 * Math.sin(time * 1.7 + seed);
  if (isAsleep) {
    return {
      ...standing,
      pitch: standing.pitch + breath,
      neck: 0.42,
      head: -0.22 + breath,
      reachOut: -0.5,
    };
  }
  // It looks to one place, and quickly to the next one.
  const long = 2.6;
  const slot = Math.floor(time / long + seed * 0.37);
  const own = time / long + seed * 0.37 - slot;
  const look = (n) =>
    getRandom(n % 9973, seed + 3) < 0.45 ? 0 : getRandom(n % 9973, seed + 4) - 0.5;
  const turnHead = mixOf(look(slot - 1), look(slot), step(own, 0, 0.1)) * 1.7;
  const nod = 0.1 * (getRandom(slot % 9973, seed + 5) - 0.4) * step(own, 0, 0.12);
  const wag =
    getRandom(slot % 9973, seed + 6) > 0.7 ? 0.1 * Math.sin(own * 26) * clamp(1 - own * 2.6) : 0;
  return {
    ...standing,
    pitch: standing.pitch + breath,
    turnHead,
    neck: nod,
    head: -0.6 * nod,
    tail: { ...standing.tail, wag },
  };
}
