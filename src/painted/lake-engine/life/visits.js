// Who comes to a view, when, and what for. A visit can start in every slot of the world clock. Fixed random numbers and
// the hour of the day pick it, so the same moment always has the same visitors. Each visit is a list of ways and stops,
// and where somebody is follows from the clock alone. People come from outside and go home again. Few come early and
// late, and few in the rain.

import { clamp, getRandom, step } from "../../engine/math.js";

// A new visit can start every SLOT seconds, and none lasts longer than LONGEST_SLOTS of them.
const SLOT = 41;
const LONGEST_SLOTS = 8;
// When the hour of the day jumps by more than this, somebody else is there.
const JUMP_HOURS = 0.5;
const MOST_AT_ONCE = 2;
// Nobody comes back within this time, and everybody has other clothes then.
const AWAY_SECONDS = 280;
const LOOKS_EACH = 4;
const PIXELS_PER_METER = 23.4;
const OUTSIDE = { left: -46, right: 686 };

// Who walks together: gap is how many meters a person is behind the first one. speed is in meters a second.
export const PARTIES = {
  dogWalkers: {
    speed: 1.3,
    walkers: [
      { name: "man", gap: 0 },
      { name: "woman", gap: 1 },
    ],
    dogGap: -1.75,
  },
  dogMan: { speed: 1.35, walkers: [{ name: "man", gap: 0 }], dogGap: -1.75 },
  family: {
    speed: 1,
    walkers: [
      { name: "dad", gap: 0 },
      { name: "boy", gap: 0.95 },
      { name: "girl", gap: 1.75 },
    ],
  },
  boy: { speed: 1.45, walkers: [{ name: "olderBoy", gap: 0 }] },
  olderCouple: {
    speed: 0.85,
    walkers: [
      { name: "olderMan", gap: 0 },
      { name: "olderWoman", gap: 0.95 },
    ],
  },
  olderWoman: { speed: 0.8, walkers: [{ name: "olderWoman", gap: 0 }] },
  woman: { speed: 1.35, walkers: [{ name: "woman", gap: 0 }] },
  dad: { speed: 1.4, walkers: [{ name: "dad", gap: 0 }] },
};

// What they come for. place: only one party at a time can be there. hours: when it happens, hardy: also in the rain.
const REASONS = [
  { party: "dogWalkers", weight: 3, hours: [6, 23.5], isHardy: true },
  { party: "dogMan", weight: 2, hours: [5.5, 24], isHardy: true },
  { party: "boy", weight: 2, hours: [7.2, 20.5] },
  { party: "dad", weight: 1.5, hours: [6.5, 23], isHardy: true },
  { party: "woman", weight: 1.5, hours: [6.5, 22.5], isHardy: true },
  {
    party: "olderCouple",
    weight: 3.5,
    hours: [8.5, 21.3],
    place: "bench",
    stop: "sit",
    seconds: [70, 190],
  },
  { party: "woman", weight: 1.2, hours: [10, 21], place: "bench", stop: "sit", seconds: [60, 140] },
  {
    party: "family",
    weight: 3,
    hours: [9, 19.5],
    place: "shore",
    stop: "throw",
    seconds: [40, 80],
    needsWater: true,
  },
  {
    party: "olderWoman",
    weight: 2,
    hours: [9, 19],
    place: "shore",
    stop: "throw",
    seconds: [50, 100],
    needsWater: true,
  },
  { party: "family", weight: 1.5, hours: [9, 20] },
  { party: "dad", weight: 1, hours: [6, 22], place: "jetty", stop: "stand", seconds: [40, 110] },
  {
    party: "olderCouple",
    weight: 1,
    hours: [9, 21],
    place: "jetty",
    stop: "stand",
    seconds: [30, 70],
  },
];

// How many come at an hour, from 0 to 1.
function getCrowd(hour) {
  return 0.04 + 0.96 * step(hour, 5.2, 9) * (1 - step(hour, 19, 23.4));
}

function getHoursApart(hour, other) {
  const apart = Math.abs(hour - other);
  return Math.min(apart, 24 - apart);
}

// path: the rows of the feet of who goes to the right and to the left. places: where people stop, { bench, shore, jetty },
// each with a way to it: a list of { x, foot }, and for the bench the seats.
export function makeVisits({ path, places }) {
  let visits = [];
  // What the visits are planned for. plannedSlot: the last slot that is planned.
  let plannedSlot = -Infinity;
  let plannedClock = 0;
  let plannedSeason = "";
  let wasWet = false;

  // Plans the visits up to now, on the world clock in seconds. clock is the hour of the day. After a jump of the clock,
  // or in another season, it starts again: then the ones who came in the last minutes are there at once.
  function plan(now, { clock, isCold, isFrozen, isWet }) {
    const slot = Math.floor(now / SLOT);
    const seasonNow = isCold + " " + isFrozen;
    const isJump =
      slot < plannedSlot ||
      slot > plannedSlot + LONGEST_SLOTS ||
      getHoursApart(clock, plannedClock) > JUMP_HOURS ||
      seasonNow !== plannedSeason;
    plannedClock = clock;
    plannedSeason = seasonNow;
    if (isJump) {
      visits = [];
      plannedSlot = slot - LONGEST_SLOTS;
    } else if (isWet && !wasWet) {
      // When it starts to rain, nobody stays on the bench.
      visits.forEach((visit, i) => goHome(visit, now + 3 + 7 * getRandom(i, 6)));
    }
    wasWet = isWet;
    visits = visits.filter(({ end }) => end > now - AWAY_SECONDS);
    while (plannedSlot < slot) {
      plannedSlot += 1;
      addVisit(plannedSlot, { clock, isCold, isFrozen, isWet });
    }
  }

  function addVisit(slot, { clock, isCold, isFrozen, isWet }) {
    const start = (slot + getRandom(slot, 1) * 0.8) * SLOT;
    const share = isWet ? 0.22 : isCold ? 0.55 : 0.72;
    if (getRandom(slot, 2) > getCrowd(clock) * share) {
      return;
    }
    const reason = pickReason(clock, getRandom(slot, 3), { isWet, isFrozen });
    if (reason === null) {
      return;
    }
    const visit = makeVisit(reason, start, getRandom(slot, 4), getRandom(slot, 5));
    visit.clothes = Math.floor(getRandom(slot, 6) * LOOKS_EACH);
    const near = visits.filter(
      (other) => other.start < visit.end + AWAY_SECONDS && other.end > visit.start - AWAY_SECONDS,
    );
    const others = near.filter((other) => other.start < visit.end && other.end > visit.start);
    // One bench is for one party.
    const isTaken = others.some(({ place }) => reason.place && place === reason.place);
    const isStillHere = near.some(({ names }) => names.some((name) => visit.names.includes(name)));
    if (others.length < MOST_AT_ONCE && !isTaken && !isStillHere) {
      visits.push(visit);
    }
  }

  // Ends the stop of a visit at a moment: everything after it comes earlier.
  function goHome(visit, moment) {
    const at = visit.legs.findIndex(({ stop }) => stop);
    if (at < 0) {
      return;
    }
    const stop = visit.legs[at];
    const early = stop.end - Math.max(moment, stop.start + 1);
    if (early <= 0) {
      return;
    }
    stop.end -= early;
    for (const leg of visit.legs.slice(at + 1)) {
      leg.start -= early;
      leg.end -= early;
    }
    visit.end -= early;
  }

  function pickReason(hour, chance, { isWet, isFrozen }) {
    const open = REASONS.filter(
      ({ hours, isHardy, needsWater, place }) =>
        hour >= hours[0] &&
        hour < hours[1] &&
        (!isWet || isHardy) &&
        !(needsWater && isFrozen) &&
        (!place || places[place]),
    );
    let rest = chance * open.reduce((sum, { weight }) => sum + weight, 0);
    return open.find(({ weight }) => (rest -= weight) <= 0) ?? null;
  }

  // The way of the first walker: a list of legs, each with the moment it starts and ends.
  function makeVisit({ party, place, stop, seconds }, start, sideChance, chance) {
    const { speed, walkers, dogGap } = PARTIES[party];
    const side = sideChance < 0.5 ? 1 : -1;
    const foot = side > 0 ? path.right : path.left;
    const from = { x: side > 0 ? OUTSIDE.left : OUTSIDE.right, foot };
    const to = { x: side > 0 ? OUTSIDE.right : OUTSIDE.left, foot };
    const units = speed * PIXELS_PER_METER;
    const legs = [];
    let time = start;
    let at = from;
    const walkTo = (goal) => {
      const length = Math.hypot(goal.x - at.x, (goal.foot - at.foot) * 1.6);
      // Farther up the lawn a step is shorter on the screen.
      const seconds_ = length / units;
      legs.push({ from: at, to: goal, start: time, end: time + seconds_ });
      time += seconds_;
      at = goal;
    };
    if (place) {
      const { way, face = 0 } = places[place];
      const first = way[0];
      const goIn = { x: first.x - side * 26, foot };
      walkTo(goIn);
      for (const point of way) {
        walkTo(point);
      }
      const rest = seconds[0] + (seconds[1] - seconds[0]) * chance;
      legs.push({ from: at, to: at, start: time, end: time + rest, stop, face: face || side });
      time += rest;
      for (const point of [...way].reverse().slice(1)) {
        walkTo(point);
      }
      walkTo({ x: first.x + side * 26, foot });
    }
    walkTo(to);
    const slowest = Math.max(...walkers.map(({ gap }) => gap)) / speed;
    const names = walkers.map(({ name }) => name);
    if (dogGap !== undefined) {
      names.push("dog");
    }
    return {
      start,
      end: time + slowest + 2,
      legs,
      walkers,
      names,
      dogGap,
      speed,
      side,
      place,
      units,
    };
  }

  // Where the first walker is at a time: { x, foot, side, walked, stop, seconds }.
  function follow({ legs, side }, time) {
    if (time < legs[0].start) {
      return null;
    }
    let walked = 0;
    let facing = side;
    for (const leg of legs) {
      const isNow = time < leg.end;
      const share = isNow ? (time - leg.start) / Math.max(0.001, leg.end - leg.start) : 1;
      const way = leg.to.x - leg.from.x;
      if (Math.abs(way) > 2) {
        facing = Math.sign(way);
      }
      const length = Math.hypot(way, (leg.to.foot - leg.from.foot) * 1.6);
      if (!isNow) {
        walked += length;
        continue;
      }
      // Whole steps: the feet stay on their spot, and the body goes on one unit at a time.
      const steps = leg.stop ? 0 : Math.floor(walked + length * share) - walked;
      const at = length > 0 ? clamp(steps / length) : 0;
      return {
        x: leg.from.x + way * at,
        foot: leg.from.foot + (leg.to.foot - leg.from.foot) * at,
        side: leg.stop ? leg.face : facing,
        walked: walked + steps,
        stop: leg.stop,
        seconds: time - leg.start,
      };
    }
    return null;
  }

  // Everyone who is here at a time, as actors for figures.js, the ones behind first. A walker follows the way of the
  // first one, a bit later.
  function getActors(time, { isCold, rain }) {
    const actors = [];
    for (const visit of visits) {
      if (time < visit.start - 3 || time > visit.end) {
        continue;
      }
      const people = visit.walkers
        .map(({ name, gap }, i) =>
          makeActor(visit, name, follow(visit, time - gap / visit.speed), i, { isCold, rain }),
        )
        .filter(Boolean);
      actors.push(...people);
      if (visit.dogGap === undefined || people.length === 0) {
        continue;
      }
      const place = follow(visit, time - visit.dogGap / visit.speed);
      if (place) {
        actors.push({
          name: "dog",
          pose: "walk",
          ...place,
          foot: place.foot + 1,
          isCold: false,
          owner: people[0],
        });
      }
    }
    return actors.sort((a, b) => a.foot - b.foot);
  }

  function makeActor(visit, name, place, index, { isCold, rain }) {
    if (place === null) {
      return null;
    }
    const hasUmbrella = rain > 0.25;
    if (place.stop === "sit") {
      const seat = places.bench.seats[index];
      return {
        name: name + "Seated",
        look: name,
        clothes: visit.clothes,
        pose: "sit",
        x: seat.x,
        foot: seat.foot,
        lift: 8,
        side: 1,
        isCold,
      };
    }
    const spread = place.stop ? places[visit.place].spread * index : 0;
    let pose = place.stop ? "stand" : hasUmbrella ? "hold" : "walk";
    if (place.stop === "throw" && THROWERS.includes(name)) {
      pose = "throw";
    }
    return {
      name,
      clothes: visit.clothes,
      pose,
      ...place,
      x: place.x + spread,
      seconds: place.seconds + index * 1.6,
      isCold,
      hasUmbrella: hasUmbrella && pose === "hold",
    };
  }

  // When and where somebody feeds the ducks around a time: { start, end, x, foot }, or null.
  function getFeeding(time) {
    for (const { legs } of visits) {
      const leg = legs.find(
        ({ stop, start, end }) => stop === "throw" && time > start - 3 && time < end + 25,
      );
      if (leg) {
        return {
          start: leg.start,
          end: leg.end,
          x: leg.from.x,
          foot: leg.from.foot,
          side: leg.face,
        };
      }
    }
    return null;
  }

  return { plan, getActors, getFeeding };
}

const THROWERS = ["woman", "dad", "olderWoman", "girl"];
