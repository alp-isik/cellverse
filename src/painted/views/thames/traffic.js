// The traffic on Westminster Bridge: red buses, black cabs, cars and vans. They drive on the left: who goes to
// Parliament is on the far side, who comes over to us on the near one. It follows from the clock alone.

import { getRandom, step } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { ROAD, getBridgeAway, getRoadPlace } from "./places.js";

// A new one can set out this often on each lane, in seconds. All drive at the same speed, in meters a second, so nobody runs
// into the one before.
const EVERY = 6.4;
const SPEED = 7.6;
const TRIP_SECONDS = (ROAD.to - ROAD.from) / SPEED;
// The parapet hides so much of the wheels, in meters.
const HIDDEN = 0.42;
// At size 1 a sprite is 5 units for a meter.
const SPRITE_METER = 5;
const HEADLIGHT = [1, 0.95, 0.8];
const TAILLIGHT = [1, 0.12, 0.08];

// How much of the road is full at each hour, from 0 to 1. The most at 8 and at 17.
const RUSH = [
  ...[0.26, 0.16, 0.12, 0.1, 0.12, 0.26, 0.55, 0.86],
  ...[0.95, 0.8, 0.66, 0.64, 0.66, 0.66, 0.68, 0.76],
  ...[0.88, 0.95, 0.86, 0.68, 0.55, 0.48, 0.42, 0.34],
];

export function getRush(clock) {
  const hour = Math.floor(clock) % 24;
  const share = clock - Math.floor(clock);
  return RUSH[hour] + (RUSH[(hour + 1) % 24] - RUSH[hour]) * share;
}

// How often each kind comes, by day and at night. A bus comes at night too.
const KINDS = [
  { id: "bus", day: 0.36, night: 0.34 },
  { id: "taxi", day: 0.26, night: 0.37 },
  { id: "car", day: 0.26, night: 0.22 },
  { id: "van", day: 0.12, night: 0.07 },
];

function pickKind(seed, clock) {
  const night = 1 - step(clock, 5, 6.5) * (1 - step(clock, 22, 23.5));
  let rest = getRandom(seed, 4);
  return (
    KINDS.find(({ day, night: late }) => (rest -= day + (late - day) * night) <= 0)?.id ?? "taxi"
  );
}

// The pictures of each kind on its way to the left and to the right. near: the one that is turned more to us or away from us,
// for the far end of the bridge, and how long that is next to the one from the side. side: -1 for a mirrored one.
const LOOKS = {
  bus: {
    left: { piece: "busLeft", near: { piece: "busNear", long: 0.62 } },
    right: { piece: "busRight", near: { piece: "busAway", long: 0.58 } },
    glass: 0.84,
  },
  taxi: { left: { piece: "taxiLeft" }, right: { piece: "taxiRight" } },
  car: { left: { piece: "car" }, right: { piece: "car", side: -1 } },
  van: { left: { piece: "van", side: -1 }, right: { piece: "van" } },
};
// Where the bus turns from one picture to the other, in units: x, and how long it takes.
const TURN = { from: 268, to: 292 };

// Gives everybody on the bridge: [{ kind, isLeft, meters, seed }].
export function getTraffic(time, clock) {
  return [true, false].flatMap((isLeft, lane) => {
    const last = Math.floor(time / EVERY);
    const first = Math.floor((time - TRIP_SECONDS) / EVERY) - 1;
    const all = [];
    for (let number = first; number <= last; number++) {
      const seed = number * 2 + lane;
      const gone = time - (number + 0.3 * getRandom(seed, 1)) * EVERY;
      const began = (clock - gone / 3600 + 24) % 24;
      if (gone < 0 || gone > TRIP_SECONDS || getRandom(seed, 2) > getRush(began)) {
        continue;
      }
      const way = gone * SPEED;
      const meters = isLeft ? ROAD.to - way : ROAD.from + way;
      all.push({ kind: pickKind(seed, began), isLeft, meters, seed });
    }
    return all;
  });
}

export function drawTraffic(stage, { time, clock, hour }) {
  for (const { kind, isLeft, meters } of getTraffic(time, clock)) {
    const { x, row, meter, aside } = getRoadPlace(meters);
    const look = isLeft ? LOOKS[kind].left : LOOKS[kind].right;
    const size = meter / SPRITE_METER;
    const foot = row + HIDDEN * meter;
    // The parapet of the next arch must hide its right end too.
    const { width, unit } = stage.pieces[look.piece];
    const away = getBridgeAway(x + (width / unit / 2) * size * aside);
    const far = getDepth(away * (isLeft ? 1.07 : 1.12));
    const add = (piece, wide, shown) =>
      stage.add({
        piece,
        x,
        foot,
        far,
        size,
        wide,
        side: look.side ?? 1,
        shown,
        mode: MODE.lit,
        snow: LOOKS[kind].glass ?? 0,
      });
    const turned = look.near ? step(x, TURN.from, TURN.to) : 0;
    if (turned > 0) {
      add(look.near.piece, aside / look.near.long, 1);
    }
    if (turned < 1) {
      add(look.piece, aside, 1 - turned);
    }
    if (hour.lamp > 0) {
      drawLights(stage, { x, foot, far, size, meter, aside, kind, isLeft }, hour);
    }
  }
}

// We see the headlights of who comes to us, and the red lights of who goes away: both at its left end.
function drawLights(stage, { x, foot, far, size, meter, aside, kind, isLeft }, { lamp }) {
  const { width, unit } = stage.pieces[LOOKS[kind].left.piece];
  const end = x - (width / unit / 2) * size * aside * 0.96;
  const light = {
    y: foot - 0.75 * meter,
    radius: (isLeft ? 1.5 : 0.8) * meter,
    color: isLeft ? HEADLIGHT : TAILLIGHT,
    far: far - 0.008,
    alpha: (isLeft ? 0.75 : 0.8) * lamp,
    star: 1.4,
  };
  stage.addGlow({ x: end, ...light });
  // The other lamp of the pair, on the front or the rear that is turned to us.
  stage.addGlow({ x: end + 1.7 * meter * Math.sqrt(1 - aside * aside), ...light });
}
