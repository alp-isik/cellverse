// What the views of Oslo share: the lights of its homes, offices and halls by the hour, the clouds, the glow of the city in the sky,
// and the boats of the fjord.

import { DAY_SECONDS, getRandom } from "../../engine/math.js";
import { isRoughWeather } from "../../life/moments.js";
import { getDepth, getFloorAway } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { drawWake } from "../../whole/wake.js";

// The lamps of the streets and quays: warm white, the same in the lamp, on the ground and in the water.
export const STREET_LIGHT = [1, 0.8, 0.52];
export const CLOUDS = [
  { piece: "cloudSoft", x: 330, y: 92, size: 0.9, speed: 0.45, from: 0 },
  { piece: "cloudTiny", x: 560, y: 116, size: 0.7, speed: 0.35, from: 0 },
  { piece: "cloudTower", x: 830, y: 88, size: 0.7, speed: 0.5, from: 0 },
  { piece: "streakLong", x: 130, y: 34, size: 1, speed: 0.7, from: 0.15 },
  { piece: "cloudRagged", x: 1010, y: 70, size: 0.9, speed: 0.55, from: 0.3 },
  { piece: "streakMiddle", x: 600, y: 24, size: 1.2, speed: 0.8, from: 0.3 },
  { piece: "cloudLow", x: 690, y: 118, size: 0.8, speed: 0.35, from: 0.4 },
  { piece: "cloudTower", x: 420, y: 62, size: 1, speed: 0.6, from: 0.5 },
];

// How many windows have a light on, by the hour. People go to bed from 22 on, and get up early.
const HOMES = [
  [0, 0.26],
  [1, 0.09],
  [3, 0.04],
  [5, 0.07],
  [6, 0.2],
  [7, 0.48],
  [8.5, 0.34],
  [15, 0.34],
  [16, 0.48],
  [17.5, 0.62],
  [20, 0.68],
  [22, 0.6],
  [23, 0.4],
  [24, 0.26],
];
// Most offices are dark after 20, and on a floor here and there somebody cleans or works late.
const OFFICES = [
  [0, 0.05],
  [5, 0.05],
  [6.5, 0.24],
  [8, 0.72],
  [16, 0.75],
  [17, 0.58],
  [18.5, 0.34],
  [20, 0.16],
  [22, 0.09],
  [24, 0.05],
];
// The big halls, like the one of the Opera: full until midnight, then only some of the lamps.
const HALLS = [
  [0, 1],
  [0.5, 0.8],
  [1, 0.3],
  [6, 0.3],
  [7.5, 1],
  [24, 1],
];

function follow(line, clock) {
  const next = line.findIndex(([hour]) => hour > clock);
  const [[from, few], [to, many]] = [line[next - 1], line[next]];
  return few + ((many - few) * (clock - from)) / (to - from);
}

// The lights of each sort of house now, for uLitSorts: [homes, offices, halls]. time: in seconds, for the day of the week.
export function getLights(clock, time) {
  const weekday = (Math.floor(time / DAY_SECONDS) + 4) % 7;
  const isWeekend = weekday === 0 || weekday === 6;
  return [
    follow(HOMES, clock),
    follow(OFFICES, clock) * (isWeekend ? 0.15 : 1),
    follow(HALLS, clock),
  ];
}

// How strong the marble and the towers are lit from below.
export const getFloodLight = (clock) => follow(HALLS, clock);

// The light of a big city lies low in the sky over it, and stronger under clouds.
export function drawCityGlow(stage, { columns, y, radius }, { hour, weather }) {
  const strength = hour.night * hour.lamp * (0.08 + 0.1 * weather.cover) * (1 - 0.6 * weather.fog);
  if (strength <= 0) {
    return;
  }
  const color = mixColors([0.95, 0.68, 0.46], [1, 0.62, 0.36], weather.cover);
  for (const x of columns) {
    stage.addGlow({ x, y, radius, color, far: 0.99, alpha: strength, star: 0 });
  }
}

const mixColors = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share);

// Small boats are on the water from May to September, by day, when it does not blow or rain hard. A new one can set out every so
// many seconds: the slowest one is across by then.
const SMALL_BOATS = { every: 230, from: 9, to: 20.5 };
// Which one comes: { most (the random number up to which it is this one), speed (in meters a second), painted (the way it goes in
// its painting, 1 is to the left) }. Over the last number nobody comes.
const KINDS = [
  { id: "sail", most: 0.34, speed: 2.4, painted: 1 },
  { id: "oldSail", most: 0.44, speed: 2.2, painted: -1 },
  { id: "motorboat", most: 0.74, speed: 3, painted: 1 },
];

// The small boat that is out now: { kind, seconds (since it set out), seed }, or null.
function getSmallBoat({ time, clock, season, weather }) {
  const seed = Math.floor(time / SMALL_BOATS.every);
  const seconds = time - seed * SMALL_BOATS.every;
  const began = clock - seconds / 3600;
  const isRough = isRoughWeather(weather);
  if (!season.isWarm || isRough || began < SMALL_BOATS.from || began > SMALL_BOATS.to) {
    return null;
  }
  const kind = KINDS.find(({ most }) => getRandom(seed, 31) < most);
  const isHidden = weather.fog > 0.2 && kind?.id !== "motorboat";
  return kind === undefined || isHidden ? null : { kind, seconds, seed };
}

// At size 1 a sprite is 5 units for a meter.
export const SPRITE_METER = 5;

export function getHalf(stage, piece) {
  const { width, unit } = stage.pieces[piece];
  return width / unit / 2;
}

// A boat with its mirror image in the calm water. foot: the row of its water line. meter: how many units a meter is there. isLeft: it
// goes to the left. painted: the way it goes in the painting, 1 is to the left. glass: how far down its windows go. lights:
// what shines at night, in meters from its middle and over the water. speed: in units a second, 0 for no wake.
export function drawBoat(stage, boat, { time, hour }) {
  const { piece, x, foot, meter, far, isLeft, painted = 1, glass = 0, lights = [] } = boat;
  const { speed = 0, way = null, turn = 0, seed = 0, alpha = 1 } = boat;
  const size = meter / SPRITE_METER;
  const side = isLeft ? painted : -painted;
  const rocks = foot + 0.05 * meter * Math.sin(time * 1.2 + seed);
  const look = { piece, x, foot: rocks, size, side, turn, mode: MODE.lit, snow: glass, alpha };
  // Calm water shows it nearly as clear as it is, but shorter.
  const image = { far: far + 0.002, mode: MODE.mirror, alpha: 0.55 * alpha, stretch: -0.86 };
  stage.add({ ...look, turn: -turn, ...image });
  stage.add({ ...look, far });
  if (speed > 0) {
    const half = getHalf(stage, piece) * size;
    const wake = { x, foot: rocks, far, side: isLeft ? 1 : -1, half, speed, way };
    drawWake(stage, wake, time);
  }
  if (hour.lamp <= 0) {
    return;
  }
  for (const { along, up, color = STREET_LIGHT, radius } of lights) {
    const place = { x: x - (isLeft ? 1 : -1) * along * meter, y: rocks - up * meter };
    const light = { color, far: far - 0.01, alpha: 0.75 * hour.lamp * alpha, star: 1.3 };
    stage.addGlow({ ...place, radius: radius * meter, ...light });
  }
}

// The small boat that crosses a view now. ways: [{ from: { x, row }, to: { x, row } }]: each boat takes one of them, there or
// back. getMeter(row): how many units a meter is on that row. horizon: the row of our eyes.
export function drawSmallBoats(stage, { ways, getMeter, horizon }, now) {
  const boat = getSmallBoat(now);
  if (boat === null) {
    return;
  }
  const { kind, seconds, seed } = boat;
  const way = ways[seed % ways.length];
  const [from, to] = seed % 7 < 4 ? [way.from, way.to] : [way.to, way.from];
  // As fast as the middle of its way asks for, so it never speeds up.
  const pace = kind.speed * getMeter((from.row + to.row) / 2);
  const share = (seconds * pace) / Math.abs(to.x - from.x);
  if (share > 1) {
    return;
  }
  const x = from.x + (to.x - from.x) * share;
  const row = from.row + (to.row - from.row) * share;
  // The wind leans the sail to the other side.
  const lean = (now.windSide ?? 1) * (0.03 + 0.05 * now.getWind(x));
  const rocks = 0.012 * Math.sin(now.time);
  drawBoat(
    stage,
    {
      piece: kind.id,
      painted: kind.painted,
      isLeft: to.x < from.x,
      x,
      foot: row,
      meter: getMeter(row),
      far: getDepth(getFloorAway(row, horizon)),
      speed: pace,
      way: seconds * pace,
      turn: (kind.id === "motorboat" ? 0 : lean) + rocks,
      seed,
    },
    now,
  );
}
