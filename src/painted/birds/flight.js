// The way of a bird through the air: a soft line in the space of the view, from one place to another. It starts and ends slowly.
//
// A place is [right, away, up] in meters from our eyes. The view is a window: what is twice as far away is half as big.

import { clamp } from "../engine/math.js";

// How far the window is away, in units of the picture: its width is as wide as in a photo.
const WINDOW = 554;
const STEP_SECONDS = 0.1;
const GRAVITY = 9.8;
// How fast it gets on its way, and how hard it brakes, in meters per second each second.
const STARTS = 7;
const STOPS = 5;

// x, y: a place in the picture. meter: how many units a meter is there. horizon: the row of our eyes.
export const toSpace = ({ x, y, meter }, horizon) => [
  (x - 320) / meter,
  WINDOW / meter,
  (horizon - y) / meter,
];

export function toPicture([right, away, up], horizon) {
  const meter = WINDOW / Math.max(0.5, away);
  return { x: 320 + right * meter, y: horizon - up * meter, meter };
}

const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const between = (a, b, t) => a.map((value, k) => value + (b[k] - value) * t);

// A curve through all points, with a point every grain meters. The way from one point to the next is as long as it is in space,
// so it does not swing out at a short one.
function getCurve(points, grain) {
  const all = [points[0], ...points, points.at(-1)];
  const line = [];
  for (let i = 1; i < all.length - 2; i++) {
    const [p0, p1, p2, p3] = all.slice(i - 1, i + 3);
    const gap = (a, b) => Math.max(0.01, Math.sqrt(far(a, b)));
    const [t0, t1, t2] = [gap(p0, p1), gap(p1, p2), gap(p2, p3)];
    const from = p1.map(
      (_, k) => p2[k] - p1[k] + t1 * ((p1[k] - p0[k]) / t0 - (p2[k] - p0[k]) / (t0 + t1)),
    );
    const to = p1.map(
      (_, k) => p2[k] - p1[k] + t1 * ((p3[k] - p2[k]) / t2 - (p3[k] - p1[k]) / (t1 + t2)),
    );
    const count = Math.ceil(far(p1, p2) / grain) + 1;
    for (let n = 0; n < count; n++) {
      const t = n / count;
      const [a, b] = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t];
      const [c, d] = [-2 * t ** 3 + 3 * t * t, t ** 3 - t * t];
      line.push(p1.map((_, k) => a * p1[k] + b * from[k] + c * p2[k] + d * to[k]));
    }
  }
  return [...line, points.at(-1)];
}

// Wide turns: each point moves to the middle of the ones around it, the ends stay.
function soften(line, reach) {
  const sums = [[0, 0, 0]];
  for (const point of line) {
    sums.push(point.map((value, k) => sums.at(-1)[k] + value));
  }
  return line.map((_, i) => {
    const half = Math.min(reach, i, line.length - 1 - i);
    const [a, b] = [sums[i - half], sums[i + half + 1]];
    return a.map((value, k) => (b[k] - value) / (2 * half + 1));
  });
}

// points: the places on its way, with the first and the last one. speed: in meters per second. isStart, isEnd: it starts or lands
// there, and does not only cross the picture. grain: how fine the line is, in meters. Gives { long (seconds), at }.
export function makeFlight(points, { speed, grain = 0.4, isStart = true, isEnd = true }) {
  const line = soften(soften(getCurve(points, grain), 9), 6);
  const ways = [0];
  for (let i = 1; i < line.length; i++) {
    ways.push(ways[i - 1] + far(line[i - 1], line[i]));
  }
  const whole = ways.at(-1);
  const getSpeed = (way) =>
    Math.min(
      speed,
      isStart ? Math.sqrt(2 * STARTS * (way + 0.05)) : speed,
      isEnd ? Math.sqrt(2 * STOPS * (whole - way + 0.02)) : speed,
    );
  // When it is where, and then where it is after each step of time.
  const times = [0];
  for (let i = 1; i < line.length; i++) {
    const gone = ways[i] - ways[i - 1];
    times.push(times[i - 1] + gone / getSpeed((ways[i] + ways[i - 1]) / 2));
  }
  const long = times.at(-1);
  const count = Math.ceil(long / STEP_SECONDS) + 1;
  const places = [];
  let i = 1;
  for (let n = 0; n < count; n++) {
    const time = Math.min(long, n * STEP_SECONDS);
    while (i < times.length - 1 && times[i] < time) {
      i += 1;
    }
    const share = (time - times[i - 1]) / Math.max(1e-6, times[i] - times[i - 1]);
    places.push(between(line[i - 1], line[i], clamp(share)));
  }

  const getPlace = (seconds) => {
    const at = clamp(seconds / long) * (count - 1);
    const n = Math.min(count - 2, Math.floor(at));
    const t = at - n;
    // A soft line through 4 steps.
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => places[Math.max(0, Math.min(count - 1, n + k))]);
    return b.map(
      (value, k) =>
        value +
        0.5 *
          t *
          (c[k] -
            a[k] +
            t * (2 * a[k] - 5 * value + 4 * c[k] - d[k] + t * (3 * (value - c[k]) + d[k] - a[k]))),
    );
  };

  // Where it is, and how it moves there: { place, yaw, climb (an angle), bank, slow (from 0 to 1) }.
  function at(seconds) {
    const wide = 0.25;
    const time = Math.max(wide, Math.min(long - wide, seconds));
    const [before, here, after] = [time - wide, time, time + wide].map(getPlace);
    const pace = after.map((value, k) => (value - before[k]) / (2 * wide));
    const push = after.map((value, k) => (value - 2 * here[k] + before[k]) / (wide * wide));
    const flat = Math.hypot(pace[0], pace[1]);
    const yaw = Math.atan2(pace[1], pace[0]);
    // How hard it turns to its right side.
    const aside = push[0] * Math.sin(yaw) - push[1] * Math.cos(yaw);
    return {
      place: getPlace(seconds),
      yaw,
      climb: Math.atan2(pace[2], Math.max(0.6, flat)),
      bank: Math.max(-0.95, Math.min(0.95, Math.atan(aside / GRAVITY) * 1.15)),
      slow: 1 - clamp(Math.hypot(...pace) / speed),
    };
  }

  return { long, at };
}
