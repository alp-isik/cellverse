// Birds that live in a view: each one flies some rounds through the sky, comes down on a rock, a post or a branch, stays there for a
// while, and goes on. It follows from the clock alone. At night and in a storm they stay where they are.

import { getRandom, step } from "../engine/math.js";
import { mixOf } from "../puppets/bones.js";
import { makeFlight, toSpace } from "./flight.js";
import { getResting } from "./poses.js";

const between = ([least, most], share) => least + (most - least) * share;
// How long it looks one way before it turns around, and before it leaves it looks where it wants to go.
const LOOKS = 13;
const LEAVES = 6;

// perches: [{ x, y, far, meter (how many units a meter is there), yaw (where it looks) }], where the feet stand. sky: { left, right, top, bottom,
// far, meter }, where they fly. rounds: how many places in the sky they go to on one flight, at least and at most. round: how many
// seconds from one landing to the next one. isOut(now): false when they stay.
export function makePerching(birds, { name, count, perches, sky, rounds, round, horizon, isOut }) {
  const kind = birds.kinds[name];
  // Distances for the way in and out: a small bird needs less room.
  const size = Math.min(1.5, Math.max(0.16, kind.body.span / 1.35));
  const flights = new Map();
  // Who had to stay when the night came, and where; and who was in the air then.
  const held = new Map();
  const inAir = new Map();

  // No 2 of them want the same place.
  const getPerchNumber = (i, n) => (i + count * (((n * 3) % 5) + 5)) % perches.length;

  // How it stands after it came down at a place: with its back to where it came from.
  function getLandingYaw(perch, seed) {
    const side = perch.x > 320 ? 0 : Math.PI;
    return (perch.yaw ?? side) + 0.9 * (getRandom(seed, 21) - 0.5);
  }
  const getLeavingYaw = (perch, seed) =>
    (perch.yaw ?? (perch.x > 320 ? Math.PI : 0)) + 0.9 * (getRandom(seed, 22) - 0.5);

  function getFlight(i, n, start) {
    const key = [i, n, start].join();
    if (!flights.has(key)) {
      if (flights.size > 40) {
        flights.clear();
      }
      flights.set(key, planFlight(i, n, start));
    }
    return flights.get(key);
  }

  function planFlight(i, n, start) {
    const seed = (n % 9973) * 17 + i;
    const [from, to] = [perches[start], perches[getPerchNumber(i, n + 1)]];
    const startYaw = getLeavingYaw(from, seed);
    const endYaw = getLandingYaw(to, seed + 17);
    const go = ([right, away, up], yaw, along, higher) => [
      right + Math.cos(yaw) * along * size,
      away + Math.sin(yaw) * along * size,
      up + higher * size,
    ];
    const first = birds.getStand(name, toSpace(from, horizon), startYaw);
    const last = birds.getStand(name, toSpace(to, horizon), endYaw);
    const amount = Math.round(between(rounds, getRandom(seed, 23)));
    const places = Array.from({ length: amount }, (_, k) => {
      // From one side to the other and back, nearer and farther away.
      const across = (k * 0.62 + getRandom(seed, 24) + 0.3 * getRandom(seed + k, 25)) % 1;
      return toSpace(
        {
          x: between([sky.left ?? 20, sky.right ?? 620], across),
          y: between([sky.top, sky.bottom], getRandom(seed + k, 26)),
          meter: sky.meter * between([0.72, 1.45], getRandom(seed + k, 27)),
        },
        horizon,
      );
    });
    const way = [
      first,
      go(first, startYaw, 0.7, 0.35),
      go(first, startYaw, 4.5, 1.7),
      ...places,
      go(last, endYaw, -13, 4.2),
      go(last, endYaw, -5, 0.8),
      go(last, endYaw, -1.5, -0.14),
      last,
    ];
    const flight = makeFlight(way, { speed: kind.speed, grain: 0.4 * size });
    return { ...flight, seed, startYaw, endYaw, from, to, end: getPerchNumber(i, n + 1) };
  }

  function drawBird(i, now, canFly) {
    const { time, getGround } = now;
    const turn = time / round + getRandom(i, 1);
    const n = Math.floor(turn);
    const seconds = (turn - n) * round;
    const stay = held.get(i);
    const start = stay ?? getPerchNumber(i, n);
    const flight = getFlight(i, n, start);
    const rest = round - flight.long;
    const isFlying = seconds >= rest && (canFly || inAir.get(i) === n);
    if (isFlying) {
      inAir.set(i, n);
      held.delete(i);
      const age = seconds - rest;
      const left = flight.long - age;
      const free = step(age, 0.3, 4) * step(left, 0.3, 4);
      const end = age < left ? flight.from : flight.to;
      birds.drawFlying(name, {
        flight,
        seconds: age,
        seed: flight.seed,
        far: mixOf(end.far, sky.far, free),
      });
      return;
    }
    if (!canFly && !held.has(i)) {
      held.set(i, start);
    }
    const perch = perches[start];
    const place = toSpace(perch, horizon);
    const look = { place, far: perch.far, time, ground: getGround?.(perch) ?? null };
    // It just came down.
    const before = getFlight(i, n - 1, getPerchNumber(i, n - 1));
    if (stay === undefined && seconds < 6) {
      const own = { ...look, flight: before, seed: before.seed, seconds, yaw: before.endYaw };
      if (birds.drawSettling(name, own)) {
        return;
      }
    }
    const until = rest - seconds;
    if (canFly && birds.drawCrouching(name, { ...look, seconds: until, yaw: flight.startYaw })) {
      return;
    }
    // While it rests, it turns around now and then, with some small steps.
    const getYaw = (slot) => {
      if (stay === undefined && slot === 0) {
        return before.endYaw;
      }
      const random = getRandom(flight.seed + slot, 28);
      return random < 0.45 ? before.endYaw + 0.5 * (random - 0.2) : flight.startYaw + random - 0.7;
    };
    const slot = Math.floor(seconds / LOOKS);
    const own = seconds - slot * LOOKS;
    let yaw = turnTo(getYaw(Math.max(0, slot - 1)), getYaw(slot), step(own, 0, 0.8));
    let steps = slot > 0 ? own / 0.8 : 1;
    if (canFly && until < LEAVES) {
      yaw = turnTo(yaw, flight.startYaw, step(until, LEAVES, LEAVES - 0.8));
      steps = (LEAVES - until) / 0.8;
    }
    const isStepping = steps < 1;
    const pose = getResting(kind.standing, { time, seed: i * 7 + 3, isAsleep: !canFly });
    birds.drawStanding(name, {
      ...look,
      yaw,
      pose,
      crouch: isStepping ? 0.1 * Math.abs(Math.sin(steps * 3 * Math.PI)) : 0,
      act: canFly ? "stand" : "sleep",
    });
  }

  return function drawPerching(now) {
    const canFly = isOut(now);
    for (let i = 0; i < count; i++) {
      drawBird(i, now, canFly);
    }
  };
}

// From one direction to another, the short way around.
function turnTo(from, to, share) {
  const way = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + way * share;
}
