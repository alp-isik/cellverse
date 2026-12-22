// The tide and the boats of the Thames. The river rises and falls twice a day, as the moon pulls it: at new and at full moon
// it is high in London about 2 hours after noon and after midnight.

import { DAY_SECONDS, clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { getBridgeAway, getRiverAway, getTideRow } from "./places.js";

const TIDE_HOURS = 12.42;
const LATE_HOURS = 2;
// The most that the water rises, as a share of our height over it.
const MOST_TIDE = 0.23;
// How far the stream carries the waves from low to high water, in bottoms.
const STREAM = 300;
const FOAM = [0.8, 0.87, 0.87];
const WARM = [1, 0.8, 0.5];
const BLUE = [0.3, 0.5, 1];

// Hours since the last high water. hour: of the day. moonPhase: 0 is new, 0.5 full.
function getTideHours(hour, moonPhase) {
  const high = 12 + LATE_HOURS + 24 * moonPhase;
  return (((hour - high) % TIDE_HOURS) + TIDE_HOURS) % TIDE_HOURS;
}

const getTurn = (hour, moonPhase) => (2 * Math.PI * getTideHours(hour, moonPhase)) / TIDE_HOURS;

// How high the water stands, from 0 (low water) to MOST_TIDE. It rises most at new and at full moon.
export function getTide(hour, moonPhase) {
  const spring = 0.8 + 0.2 * Math.cos(4 * Math.PI * moonPhase);
  return MOST_TIDE * (0.5 + 0.5 * spring * Math.cos(getTurn(hour, moonPhase)));
}

// How far the waves went by now: to the right with the ebb, to the left with the flood.
export function getStream(time, moonPhase) {
  return -STREAM * Math.cos(getTurn((time / 3600) % 24, moonPhase));
}

// The ways of the boats, on the row of the water at low tide. They keep to the right: who goes up the river passes behind the
// others, and goes under the 4th arch. Who comes down comes out of the 3rd one.
// bridge: the column where it passes the face of the bridge.
const UP = { from: { x: 722, row: 236.8 }, to: { x: 262, row: 230.6 }, side: 1, bridge: 333 };
const DOWN = { from: { x: 204, row: 234.5 }, to: { x: 736, row: 241.4 }, side: -1, bridge: 274 };
// So many units behind the face, the shade under the bridge hides a boat.
const SHADE = 62;
// A boat at 1 is 5 units for a meter. The painter made the river narrower than it is, so boats are smaller too.
const getSize = (row) => (row - 215.6) * 0.0212;

// speed: in units a second. lights: what shines at night, in units of the sprite from its middle and its foot. glass: how far
// down its windows go.
const BOATS = {
  riverBus: { speed: 9, glass: 0.72, lights: [{ x: -78, y: 9, color: WARM, radius: 26 }] },
  sightseeing: { speed: 5.4, glass: 0.78, lights: [{ x: -52, y: 18, color: WARM, radius: 24 }] },
  police: {
    speed: 6.5,
    glass: 0.5,
    lights: [
      { x: -2, y: 27, color: BLUE, radius: 30 },
      { x: -18, y: 20, color: WARM, radius: 20 },
    ],
  },
};

export const getWeekday = (time) => (Math.floor(time / DAY_SECONDS) + 4) % 7;

// What can come, for getMoments: how often, by the hour of the day.
export const BOAT_KINDS = [
  {
    id: "riverBus",
    slots: 3,
    weight: ({ clock, isStormy }) => (isStormy ? 0 : 3 * getOpen(clock, 6.4, 22.4)),
  },
  {
    id: "sightseeing",
    slots: 4,
    weight: ({ clock, isStormy, isWarm }) =>
      isStormy ? 0 : (isWarm ? 2.4 : 1.1) * getOpen(clock, 10, 18),
  },
  {
    id: "police",
    slots: 3,
    weight: ({ clock }) => 0.35 + 1.5 * (1 - getOpen(clock, 5.5, 21)),
  },
];

function getOpen(clock, from, to) {
  return step(clock, from, from + 0.4) * (1 - step(clock, to - 0.4, to));
}

// event: { id, seconds, seed }, see getMoments.
export function drawBoatTrip(stage, { id, seconds, seed }, { time, hour, tide }) {
  const { speed, glass, lights } = BOATS[id];
  const { from, to, side, bridge } = getRandom(seed, 5) < 0.5 ? UP : DOWN;
  const share = (seconds * speed) / Math.abs(to.x - from.x);
  if (share > 1) {
    return;
  }
  const x = from.x + (to.x - from.x) * share;
  const lowRow = from.row + (to.row - from.row) * share;
  const size = getSize(lowRow);
  const foot = getTideRow(lowRow, tide) + 0.35 * Math.sin(time * 1.3 + seed);
  const half = getHalf(stage, id) * size;
  const look = { piece: id, x, foot, size, side, mode: MODE.lit, snow: glass };
  // One part of it is under the bridge already, and we see that through the arch.
  const inside = Math.min(1, Math.max(0, (bridge - (x - half)) / (2 * half)));
  const far = getDepth(getRiverAway(lowRow));
  if (inside > 0) {
    const shade = clamp(1 - (bridge - (x - half)) / (SHADE + half));
    const behind = getDepth(getBridgeAway(bridge) * 1.075);
    const part = side > 0 ? [0, inside] : [1 - inside, 1];
    stage.add({ ...look, far: behind, part, alpha: shade });
  }
  if (inside === 1) {
    return;
  }
  const part = side > 0 ? [inside, 1] : [0, 1 - inside];
  stage.add({ ...look, part, far: far + 0.002, mode: MODE.mirror, alpha: 0.5, stretch: -0.8 });
  stage.add({ ...look, part, far });
  if (inside === 0) {
    drawWake(stage, { x, foot, far, side, half, speed }, time);
  }
  if (hour.lamp > 0 && inside === 0) {
    for (const light of lights) {
      const place = { x: x + light.x * size * side, y: foot - light.y * size };
      const { color, radius } = light;
      const alpha = 0.75 * hour.lamp;
      stage.addGlow({ ...place, radius: radius * size, color, far: far - 0.01, alpha, star: 1.3 });
    }
  }
}

function getHalf(stage, id) {
  const { width, unit } = stage.pieces[id];
  return width / unit / 2;
}

// The screw leaves a white trail that breaks up, and the bow a wave that runs out toward us. The far arm of it is hidden
// behind the hull, and seen from so low everything lies close together.
function drawWake(stage, { x, foot, far, side, half, speed }, time) {
  const stern = x + side * half * 0.94;
  const long = speed * 9;
  const count = Math.round(8 + 2.4 * speed);
  const look = { color: FOAM, far: far - 0.003 };
  for (let i = 0; i < count; i++) {
    // Each bit of foam stays where it was made, and the boat goes on.
    const number = Math.floor((time * speed) / 4) - i;
    const behind = (time * speed) / 4 - number;
    const share = (behind * 4) / long;
    if (share > 1) {
      continue;
    }
    const at = stern + side * behind * 4;
    const wide = (2.4 + 4.6 * getRandom(number, 7)) * (1 - 0.5 * share);
    const y = foot + (getRandom(number, 8) - 0.35) * (0.7 + 1.5 * share);
    const alpha = 0.85 * (1 - share) ** 1.4;
    stage.addLine({ x: at - wide / 2, y }, { x: at + wide / 2, y }, { ...look, width: 0.6, alpha });
    // The arm of the bow wave, farther and farther out.
    const arm = x - side * half * 0.9 + side * behind * 4;
    const out = foot + 0.25 + 3.4 * share + 0.25 * getNoise(time * 1.6, number);
    const light = { ...look, width: 0.45, alpha: 0.5 * (1 - share) };
    stage.addLine({ x: arm - wide * 0.4, y: out }, { x: arm + wide * 0.4, y: out + 0.15 }, light);
  }
}
