// Leaves that let go of the trees in autumn, swing down and drift with the wind.

import { getRandom } from "../engine/math.js";

const COLORS = [
  [0.96, 0.74, 0.22],
  [0.9, 0.46, 0.16],
  [0.72, 0.3, 0.12],
  [0.84, 0.62, 0.2],
];

// area: { left, right, top, bottom }, where they start and end, in units. far: [nearest, farthest].
export function drawLeaves(stage, { count, area, far }, { time, getWind }) {
  for (let i = 0; i < count; i++) {
    const seconds = 9 + 9 * getRandom(i, 2);
    const turn = time / seconds + getRandom(i, 1);
    const seed = Math.floor(turn) * 31 + i;
    const share = turn - Math.floor(turn);
    const startX = area.left + (area.right - area.left) * getRandom(seed, 3);
    const swing = Math.sin(share * 21 + i) * (6 + 7 * getRandom(seed, 4));
    const x = startX + swing + share * (30 + 130 * getWind(startX));
    const y = area.top + (area.bottom - area.top) * share;
    const depth = far[0] + (far[1] - far[0]) * getRandom(seed, 5);
    const size = 3.6 - 2.6 * depth;
    const angle = Math.cos(share * 21 + i) * 1.2 + share * 8;
    const half = { x: Math.cos(angle) * size * 0.5, y: Math.sin(angle) * size * 0.5 };
    stage.addLine(
      { x: x - half.x, y: y - half.y },
      { x: x + half.x, y: y + half.y },
      {
        // It turns around itself on the way: now flat, now thin.
        width: size * (0.2 + 0.4 * Math.abs(Math.sin(share * 34 + i))),
        color: COLORS[seed % COLORS.length],
        far: depth,
        alpha: Math.min(1, (1 - share) * 8, share * 12),
      },
    );
  }
}
