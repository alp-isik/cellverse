// Who walks through a whole painting, and when. It follows from the clock alone: a moment always has the same people.
// A route says where somebody is after so many meters, so it can go up, away from us, or over a bridge.

import { getRandom, step } from "../engine/math.js";
import { PARTIES } from "../lake-engine/life/visits.js";
import { getDepth, toFloor, toPicture } from "./floor.js";

// On every route, a new party can set out this often, in seconds. Nobody is on the way for longer.
const SLOT = 170;

// How many come at an hour, from 0 to 1.
export function getCrowd(hour) {
  return 0.03 + 0.97 * step(hour, 5.5, 9.5) * (1 - step(hour, 19, 23));
}

// Where the first one of a party is after some seconds: { meters, stop }.
function follow({ stops = [] }, seconds, speed, seed) {
  let time = seconds;
  let from = 0;
  for (const [i, { at, wait, pose = "stand", side }] of stops.entries()) {
    const walk = (at - from) / speed;
    if (time < walk) {
      return { meters: from + time * speed };
    }
    const rest = wait[0] + (wait[1] - wait[0]) * getRandom(seed, 31 + i);
    if (time < walk + rest) {
      return { meters: at, stop: { pose, side, seconds: time - walk, rest } };
    }
    time -= walk + rest;
    from = at;
  }
  return { meters: from + time * speed };
}

// routes: [{ length (in meters), at(meters) gives { x, foot, adult, side }, stops, parties, share }]. share: how often
// somebody comes on a busy hour, from 0 to 1. names: other figures for some of the people.
export function makeStrolls(routes, names = {}) {
  // now: { time, clock, isCold, isWet }. Gives the actors for walkers.js. A dog has its owner in owner.
  function getActors({ time, clock, isCold, isWet }) {
    return routes.flatMap((route, r) => {
      const slot = Math.floor(time / SLOT);
      return [slot - 1, slot].flatMap((number) => {
        const seed = number * 7 + r;
        const start = (number + 0.5 * getRandom(seed, 1)) * SLOT;
        const hour = (((clock - (time - start) / 3600) % 24) + 24) % 24;
        const share = route.share * (isWet ? 0.25 : isCold ? 0.7 : 1);
        if (time < start || getRandom(seed, 2) > getCrowd(hour) * share) {
          return [];
        }
        return getParty(route, seed, time - start, isCold);
      });
    });
  }

  function getParty(route, seed, seconds, isCold) {
    const party = PARTIES[route.parties[Math.floor(getRandom(seed, 3) * route.parties.length)]];
    const isBack = route.isOneWay ? false : getRandom(seed, 4) < 0.5;
    const clothes = Math.floor(getRandom(seed, 5) * 4);
    // They walk in a row, and stop in it too: each one is always as far behind the first as at the start.
    const gaps = [...party.walkers.map(({ gap }) => gap), party.dogGap ?? 0];
    const first = follow(route, seconds + Math.min(...gaps) / party.speed, party.speed, seed);
    const getActor = (name, gap, i) => {
      const walked = first.meters - gap;
      if (walked < 0 || walked > route.length) {
        return null;
      }
      const place = { meters: walked, stop: first.stop };
      const meters = isBack ? route.length - walked : walked;
      const { side, ...spot } = route.at(meters, i);
      return {
        name: names[name] ?? name,
        pose: place.stop ? place.stop.pose : "walk",
        meters: place.meters,
        clothes,
        isCold: isCold && name !== "dog",
        ...spot,
        side: place.stop?.side ?? side * (isBack ? -1 : 1),
      };
    };
    const people = party.walkers.map(({ name, gap }, i) => getActor(name, gap, i)).filter(Boolean);
    if (party.dogGap !== undefined && people.length > 0) {
      const dog = getActor("dog", party.dogGap, 0);
      if (dog !== null) {
        people.push({ ...dog, pose: "walk", owner: people[0] });
      }
    }
    return people;
  }

  return { getActors };
}

const ADULT_METERS = 1.74;

// The same places, for somebody who walks beside: so many meters to the right, and nearer to us.
export function moveAside(points, { right = 0, nearer = 0 }, horizon, eye) {
  return points.map(({ x, foot }) => {
    const { across, away } = toFloor(x, foot, horizon);
    const place = { across: across + right / eye, away: Math.max(0.3, away - nearer / eye) };
    const { x: atX, row } = toPicture(place, horizon);
    return { x: atX, foot: row };
  });
}

// A way over the level floor. points: [{ x, foot }] in units. eye: how high the camera stands over the floor, in
// meters. Farther away, people are smaller and seem slower, as they should.
export function makeFloorWay(points, horizon, eye) {
  const places = points.map(({ x, foot }) => toFloor(x, foot, horizon));
  const legs = places.slice(1).map((to, i) => {
    const from = places[i];
    return { from, to, meters: Math.hypot(to.across - from.across, to.away - from.away) * eye };
  });
  const length = legs.reduce((sum, { meters }) => sum + meters, 0);

  function at(meters) {
    let rest = Math.min(length, Math.max(0, meters));
    let i = 0;
    while (i < legs.length - 1 && rest > legs[i].meters) {
      rest -= legs[i].meters;
      i += 1;
    }
    const leg = legs[i];
    const share = Math.min(1, rest / leg.meters);
    const across = leg.from.across + (leg.to.across - leg.from.across) * share;
    const away = leg.from.away + (leg.to.away - leg.from.away) * share;
    const { x, row } = toPicture({ across, away }, horizon);
    const isRight = toPicture(leg.to, horizon).x > toPicture(leg.from, horizon).x;
    return {
      x,
      foot: row,
      far: getDepth(away),
      adult: (ADULT_METERS / eye) * (row - horizon),
      side: isRight ? 1 : -1,
    };
  }

  return { length, at, getMeter: (foot) => (foot - horizon) / eye };
}
