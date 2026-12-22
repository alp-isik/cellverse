// Small math of bones: 2 bones that reach for a place, and soft curves through a few values.

import { getTurn } from "./skin.js";

// Two bones from start to end: the direction of each. side is 1 when the joint between them points to the right.
export function reach(start, end, first, second, side) {
  const [wayX, wayY] = [end[0] - start[0], end[1] - start[1]];
  const far = Math.max(
    Math.abs(first - second) + 0.01,
    Math.min(Math.hypot(wayX, wayY), (first + second) * 0.9995),
  );
  const line = getTurn(wayX, wayY);
  const opened = Math.acos((first * first + far * far - second * second) / (2 * first * far));
  const one = line + side * opened;
  const middle = [start[0] + Math.sin(one) * first, start[1] + Math.cos(one) * first];
  const goal = [start[0] + Math.sin(line) * far, start[1] + Math.cos(line) * far];
  return [one, getTurn(goal[0] - middle[0], goal[1] - middle[1])];
}

export const mixOf = (a, b, share) => a + (b - a) * share;

// A soft curve through [share, value] points.
export function followKeys(keys, share) {
  let i = 1;
  while (i < keys.length - 1 && keys[i][0] < share) {
    i += 1;
  }
  const [from, to] = [keys[i - 1], keys[i]];
  const t = Math.min(1, Math.max(0, (share - from[0]) / (to[0] - from[0])));
  return mixOf(from[1], to[1], t * t * (3 - 2 * t));
}
