// The park bench: the same brown wooden bench in every season, like a city puts the same benches in a
// park all year (Alp, 2026-11-25). Each season draws it with BENCH_COLORS in its own colors, and its own
// fallen leaves or petals on it.

import { FINE_PIXEL, ctx } from "./canvas.js";
import { drawGrassTuft } from "./grass.js";

// Wooden slats with a light top edge and a dark underside, on dark iron ends.
export const BENCH_COLORS = {
  benchLight: "#8a5a36",
  bench: "#5a3a26",
  benchShade: "#3a2416",
  benchIron: "#26221f",
};

// Where the bench stands in every season, as a model box (see models.js).
export const BENCH_BOX = { left: 155, top: 163, width: 14, height: 7 };
// Where the feet of the bench stand.
export const BENCH_GROUND_Y = BENCH_BOX.top + BENCH_BOX.height;
// The scenes that draw the bench: autumn, the mild winter and the summer lake as a model, spring in its
// land. People sit on it there (see people.js). Add a scene here when it gets the bench.
export const BENCH_SCENES = ["spring", "autumn", "mildWinter", "summerLake"];

// True when a point of the ground lies behind the bench, so the bench hides it.
export function isBehindBench(point) {
  const isInWidth = point.x >= BENCH_BOX.left && point.x <= BENCH_BOX.left + BENCH_BOX.width;
  if (isInWidth && point.y >= BENCH_BOX.top && point.y <= BENCH_GROUND_Y) {
    return true;
  }
  return false;
}

// A park bench seen from behind, facing the lake: 2 wooden slats on the backrest, the edge of the seat
// under them, and dark iron ends with an armrest and feet. A few fallen leaves lie on it, and a grass
// tuft grows at each leg. It is 1.8 m wide and 0.9 m tall, on the scale of sizes.js.
const BENCH = {
  left: BENCH_BOX.left,
  width: BENCH_BOX.width,
  backTopY: BENCH_BOX.top,
  seatY: 167,
  groundY: BENCH_GROUND_Y,
};

export function drawBench(colors) {
  const right = BENCH.left + BENCH.width;

  // The iron ends: a post from the backrest down to the ground, a foot, and an armrest to the front.
  ctx.fillStyle = colors.benchIron;
  [BENCH.left + 1.5, right - 2.5].forEach((postX) => {
    ctx.fillRect(
      postX,
      BENCH.backTopY - FINE_PIXEL,
      1,
      BENCH.groundY - BENCH.backTopY + FINE_PIXEL,
    );
    ctx.fillRect(postX - FINE_PIXEL, BENCH.groundY - FINE_PIXEL, 2, FINE_PIXEL);
    ctx.fillRect(postX - FINE_PIXEL, BENCH.seatY - 1.5, 2, FINE_PIXEL);
  });

  // The seat's back edge shows under the backrest, a bit lighter, because its top catches the light.
  ctx.fillStyle = colors.bench;
  ctx.fillRect(BENCH.left + 1, BENCH.seatY, BENCH.width - 2, 1);
  ctx.fillStyle = colors.benchLight;
  ctx.fillRect(BENCH.left + 1, BENCH.seatY, BENCH.width - 2, FINE_PIXEL);

  // 2 slats on the backrest. Each has a light top edge and a dark underside.
  [BENCH.backTopY, BENCH.backTopY + 2].forEach((slatY) => {
    ctx.fillStyle = colors.bench;
    ctx.fillRect(BENCH.left, slatY, BENCH.width, 1.5);
    ctx.fillStyle = colors.benchLight;
    ctx.fillRect(BENCH.left, slatY, BENCH.width, FINE_PIXEL);
    ctx.fillStyle = colors.benchShade;
    ctx.fillRect(BENCH.left, slatY + 1, BENCH.width, FINE_PIXEL);
  });

  // A few fallen leaves on the top slat and on the seat.
  ctx.fillStyle = colors.fallenLeaves[0];
  ctx.fillRect(BENCH.left + 3, BENCH.backTopY - FINE_PIXEL, 1, FINE_PIXEL);
  ctx.fillStyle = colors.fallenLeaves[1];
  ctx.fillRect(BENCH.left + 10, BENCH.backTopY - FINE_PIXEL, 1, FINE_PIXEL);
  ctx.fillStyle = colors.fallenLeaves[2];
  ctx.fillRect(BENCH.left + 6, BENCH.seatY - FINE_PIXEL, 1, FINE_PIXEL);

  drawGrassTuft(BENCH.left + 2, BENCH.groundY, 6, colors.grassTuft);
  drawGrassTuft(right - 3, BENCH.groundY, 6, colors.grassTuft);
}
