// What somebody does from the moment they come until they are gone, as a list of stages: walk to a place, do something there,
// go on. Where they are at a moment follows from the list alone. Between two stages nobody jumps: a walk starts slowly and
// stops softly, and who turns around does it with a step.

import { clamp } from "../engine/math.js";

// How fast people and animals get to their speed, in meters per second, each second.
const PUSH = 1.5;
const TURN_SECONDS = 0.55;
// So many meters before and behind, the way says which way somebody faces.
const LOOK = 0.45;
// Who walks away from us at a slant looks a bit narrower, and most of all the steps do. While somebody turns, it is less.
const NARROWEST = 0.82;
const TURNS_UNDER = 0.16;

// How long a walk takes, with a slow start and a soft stop.
function getWalkSeconds(meters, speed) {
  const push = Math.min(speed / PUSH, Math.sqrt(meters / PUSH));
  const top = push * PUSH;
  return 2 * push + Math.max(0, meters - top * push) / top;
}

function getWalkMeters(seconds, meters, speed) {
  const push = Math.min(speed / PUSH, Math.sqrt(meters / PUSH));
  const top = push * PUSH;
  const all = getWalkSeconds(meters, speed);
  if (seconds < push) {
    return 0.5 * PUSH * seconds * seconds;
  }
  const left = all - seconds;
  if (left < push) {
    return meters - 0.5 * PUSH * Math.max(0, left) ** 2;
  }
  return 0.5 * top * push + top * (seconds - push);
}

// Where somebody on a way is, and how it looks from here. way: see makeFloorWay in strolls.js. aside: how much of the way goes
// to the side, from 0 (straight to us or away from us, see isAway) to 1.
function getSpot(way, meters, isBack) {
  const { x, foot } = way.at(meters);
  const [from, to] = [Math.max(0, meters - LOOK), Math.min(way.length, meters + LOOK)];
  const meter = way.getMeter(foot);
  const across = (way.at(to).x - way.at(from).x) / ((to - from) * meter);
  const goes = isBack ? -across : across;
  const aside = Math.min(1, Math.abs(goes));
  const turns = Math.min(1, aside / TURNS_UNDER);
  const wide = (NARROWEST + (1 - NARROWEST) * aside) * (0.6 + 0.4 * turns);
  const isAway = way.at(to).foot < way.at(from).foot !== isBack;
  return { x, foot, side: goes < 0 ? -1 : 1, wide, aside, isAway };
}

// stages: [{ way, from, to (in meters of the way), speed, isRunning }] for a walk, and [{ act, seconds, side }] for something at that
// place. side: -1 to face the left. long(speed): how long a step or a stride is, in meters. gait: of an animal, when its speed
// does not say it.
// Gives { seconds, at(seconds) }: { x, foot, side, wide, walk, act, seconds, left }, or null before and after.
export function makeScript(stages, long) {
  const list = [];
  let time = 0;
  // Where the last stage left somebody.
  let last = null;
  const add = (stage, seconds) => {
    list.push({ ...stage, start: time, seconds });
    time += seconds;
  };
  const turnTo = (side) => {
    if (last !== null && last.side !== side) {
      add({ spot: last, turnsTo: side }, TURN_SECONDS);
      last = { ...last, side };
    }
  };
  for (const stage of stages) {
    if (stage.way === undefined) {
      turnTo(stage.side ?? last.side);
      last = { ...last, wide: 1, aside: 1 };
      add({ act: stage.act, spot: last, detail: stage.detail }, stage.seconds);
      continue;
    }
    const { way, from = 0, to = way.length, speed, isRunning = false, gait } = stage;
    const meters = Math.abs(to - from);
    if (meters < 0.05) {
      continue;
    }
    const isBack = to < from;
    turnTo(getSpot(way, from, isBack).side);
    const all = Math.max(1, Math.round(meters / long(speed, isRunning)));
    add(
      { way, from, to, meters, isBack, speed, isRunning, gait, all, long: meters / all },
      getWalkSeconds(meters, speed),
    );
    last = getSpot(way, to, isBack);
  }

  const rest = { done: 1, all: 1, long: 0.6 };

  function at(seconds) {
    if (seconds < 0 || seconds >= time) {
      return null;
    }
    let low = 0;
    let high = list.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (list[middle].start <= seconds) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    const stage = list[low];
    const own = seconds - stage.start;
    if (stage.way !== undefined) {
      const { way, from, meters, isBack, speed, isRunning, gait, all } = stage;
      const gone = clamp(getWalkMeters(own, meters, speed) / meters) * meters;
      const walk = { done: (gone / meters) * all, all, long: stage.long, isRunning, gait };
      return {
        ...getSpot(way, isBack ? from - gone : from + gone, isBack),
        walk,
        act: null,
        speed,
      };
    }
    if (stage.turnsTo !== undefined) {
      // He is seen from the front for a moment, and gets narrow on the way.
      const share = own / TURN_SECONDS;
      const narrow = Math.max(0.5, Math.abs(Math.cos(Math.PI * share)));
      const side = share < 0.5 ? stage.spot.side : stage.turnsTo;
      const walk = { done: 1 + 2 * share, all: 3, long: 0.16 };
      return {
        ...stage.spot,
        side,
        wide: Math.min(stage.spot.wide, narrow),
        walk,
        act: null,
        isTurning: true,
      };
    }
    const left = stage.start + stage.seconds - seconds;
    return { ...stage.spot, walk: rest, act: stage.act, detail: stage.detail, seconds: own, left };
  }

  return { seconds: time, at };
}

// Who comes again and again, always as another visit. visits: [{ id, round (seconds from one to the next), offset (when the first one begins), share (how often
// it happens, from 0 to 1), isTime(state): false when nobody of them would be out, make(random, state) }]. make gives the
// members: [{ script, wait, ...look }], and random(n) is a fixed random number of this visit. A visit that began stays the
// same until its end.
export function makeVisitors(visits, getRandom) {
  const made = new Map();

  // shows(name): false for who rests (see resting.js): "people", or a kind of animal. Gives everybody who is there: { ...member, ...where the script says, id, number }.
  function getAll(time, state, shows = () => true) {
    return visits.flatMap((visit, own) => {
      const { round, share, isTime = () => true, make, key = () => "", offset = 0 } = visit;
      const number = Math.floor((time - offset) / round);
      const seconds = time - offset - number * round;
      // The hour when they came, so that nobody is gone in the middle of a walk.
      const began = { ...state, clock: (state.clock - seconds / 3600 + 24) % 24 };
      const random = (n) => getRandom(number * 13 + own * 101, n);
      const chance = typeof share === "function" ? share(began) : share;
      if (random(1) > chance || !isTime(began)) {
        return [];
      }
      const name = `${own} ${number} ${key(began)}`;
      if (!made.has(name)) {
        if (made.size > 40) {
          made.delete(made.keys().next().value);
        }
        made.set(name, make(random, began));
      }
      const members = made.get(name);
      const isOut = ({ name, kind }) => shows(kind ?? (name ? "people" : "villageDog"));
      return members.filter(isOut).flatMap(({ script, wait = 0, ...member }) => {
        const now = script.at(seconds - wait);
        return now === null ? [] : [{ ...member, ...now, id: visit.id, number, time: seconds }];
      });
    });
  }

  return { getAll };
}
