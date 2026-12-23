// Leaves that let go of the trees, swing down and go with the wind: many in autumn, now and then a single one in summer.

import { getRandom } from "../engine/math.js";

const AUTUMN = [
  [0.96, 0.74, 0.22],
  [0.9, 0.46, 0.16],
  [0.72, 0.3, 0.12],
  [0.84, 0.62, 0.2],
];
const SUMMER = [
  [0.6, 0.76, 0.24],
  [0.78, 0.76, 0.28],
  [0.44, 0.62, 0.2],
];

// area: { left, right, top, bottom }, where they start and end, in units. far: [nearest, farthest]. rest: how many times as
// long as its fall a leaf is away before the next one. colors: for the petals of a flower.
export function drawLeaves(
  stage,
  { count, area, far, isGreen = false, colors = isGreen ? SUMMER : AUTUMN, rest = 0 },
  { time, windSide = 1, getCarry },
) {
  for (let i = 0; i < count; i++) {
    const fall = 9 + 9 * getRandom(i, 2);
    const round = fall * (1 + rest);
    const turn = Math.floor(time / round + getRandom(i, 1));
    const born = (turn - getRandom(i, 1)) * round;
    const share = (time - born) / fall;
    if (share >= 1) {
      continue;
    }
    const seed = (turn % 9973) * 31 + i;
    const startX = area.left + (area.right - area.left) * getRandom(seed, 3);
    // It swings from side to side like a boat, and falls slower at the end of each swing.
    const swing = share * (15 + 9 * getRandom(seed, 6)) + i;
    const wide = 6 + 7 * getRandom(seed, 4);
    const blown = 30 * windSide * share + (110 * getCarry(startX, born)) / fall;
    const x = startX + Math.sin(swing) * wide + blown;
    const y = area.top + (area.bottom - area.top) * share - 0.22 * wide * Math.cos(2 * swing);
    const depth = far[0] + (far[1] - far[0]) * getRandom(seed, 5);
    const size = 3.6 - 2.6 * depth;
    const angle = Math.cos(swing) * 0.9 + share * 6;
    const half = { x: Math.cos(angle) * size * 0.5, y: Math.sin(angle) * size * 0.5 };
    stage.addLine(
      { x: x - half.x, y: y - half.y },
      { x: x + half.x, y: y + half.y },
      {
        // It turns around itself on the way: now flat, now thin.
        width: size * (0.14 + 0.46 * Math.abs(Math.sin(swing * 1.6 + i))),
        color: colors[seed % colors.length],
        far: depth,
        alpha: Math.min(1, (1 - share) * 8, share * 12),
      },
    );
  }
}
