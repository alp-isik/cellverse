// The fireworks of New Year over a city by the water: 12 minutes from midnight on. They follow from the clock alone.

import { getRandom } from "../engine/math.js";

const MINUTES = 12;
// A new rocket goes up this often, in seconds, and a burst glows for so long.
const EVERY = 0.62;
const LONG = 2.6;
const RISE = 1.1;
const SPARKS = 24;
const COLORS = [
  [1, 0.78, 0.36],
  [1, 0.3, 0.34],
  [0.45, 0.66, 1],
  [0.62, 1, 0.6],
  [0.96, 0.92, 1],
  [0.86, 0.45, 1],
];

// time: seconds since 1970 in the time of the place.
function isNewYear(time) {
  const date = new Date(time * 1000);
  return (
    date.getUTCMonth() === 0 &&
    date.getUTCDate() === 1 &&
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() < MINUTES
  );
}

function drawBurst(stage, { left, right, top, bottom, foot, far }, number, seconds) {
  const random = (n) => getRandom(number, n);
  const x = left + (right - left) * random(1);
  const y = top + (bottom - top) * random(2);
  const color = COLORS[Math.floor(random(3) * COLORS.length)];
  if (seconds < RISE) {
    const share = seconds / RISE;
    const at = foot - (foot - y) * (1 - (1 - share) ** 2);
    const look = { radius: 2.2, color: COLORS[0], far, alpha: 0.8 * (1 - 0.6 * share) };
    stage.addGlow({ x: x + 3 * Math.sin(share * 9), y: at, ...look, star: 1.4 });
    return;
  }
  const age = (seconds - RISE) / LONG;
  const wide = (34 + 34 * random(4)) * (1 - Math.exp(-3.4 * age));
  stage.addGlow({ x, y, radius: 74, color, far, alpha: 0.5 * Math.exp(-7 * age), star: 0 });
  for (let i = 0; i < SPARKS; i++) {
    const angle = (2 * Math.PI * (i + random(5))) / SPARKS;
    // Seen from the side, a ball of sparks has more of them near its middle.
    const own = wide * (0.45 + 0.55 * getRandom(number * 31 + i, 6));
    const glows = Math.max(0, 1 - age) * (0.55 + 0.45 * getRandom(Math.floor(seconds * 14), i));
    // Each spark draws a short trail behind it.
    for (const [back, light] of [
      [1, 1],
      [0.8, 0.5],
    ]) {
      const at = { x: x + own * back * Math.cos(angle), y: y + own * back * Math.sin(angle) };
      const look = { radius: (3.6 - 1.6 * age) * (0.6 + 0.4 * light), color, far, star: 1.5 };
      stage.addGlow({ ...at, y: at.y + 26 * age * age, ...look, alpha: glows * light });
    }
  }
}

// place: { left, right, top, bottom } where the bursts are, foot: the row where the rockets come from, far: their depth. Gives how
// bright they light the water and the stones, from 0 to 1.
export function drawFireworks(stage, place, { time, weather }) {
  if (!isNewYear(time) || weather.isStormy) {
    return 0;
  }
  const newest = Math.floor(time / EVERY);
  let light = 0;
  for (let number = newest; (newest - number) * EVERY < RISE + LONG; number--) {
    const seconds = time - number * EVERY;
    if (seconds < RISE + LONG) {
      drawBurst(stage, place, number, seconds);
      light += seconds > RISE ? Math.exp(-5 * (seconds - RISE)) : 0;
    }
  }
  return Math.min(1, light);
}
