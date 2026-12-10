// Grass: thin blades scattered over the ground, and tufts.

import { FINE_PIXEL, PIXELS_PER_STEP, ctx } from "./canvas.js";
import { makeModel } from "./models.js";

// Thin grass blades scattered over the ground, in 3 shades.
// Blades lower on the screen are taller, because they are closer.
export function drawGrassBlades(blades, bladeColors) {
  blades.forEach((blade, i) => {
    let height = 2;
    if (blade.y > 155) {
      height = 3;
    }
    // Every other blade moves half a step, so the blades do not line up.
    const x = blade.x + (i % 2) * FINE_PIXEL;
    // The tip leans left, right or not at all.
    const lean = ((i % 3) - 1) * FINE_PIXEL;
    ctx.fillStyle = bladeColors[i % bladeColors.length];
    ctx.fillRect(x, blade.y - height + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
    ctx.fillRect(x + lean, blade.y - height, FINE_PIXEL, FINE_PIXEL);
  });
}

// A tuft of grass: a flat dark patch on the ground, with thin blades that lean left or right.
// grassColors are 3 shades, dark first.
export function drawGrassTuft(centerX, groundY, width, grassColors) {
  const left = centerX - Math.floor(width / 2);
  ctx.fillStyle = grassColors[0];
  ctx.fillRect(left - 3, groundY - 1, width + 6, 3 * FINE_PIXEL);

  const bladeCount = width * PIXELS_PER_STEP;
  for (let i = 0; i < bladeCount; i++) {
    // These patterns look random but stay the same every frame.
    const bladeHeight = 2 + ((i * 7) % 4);
    const lean = ((i % 3) - 1) * FINE_PIXEL;
    const x = left + i * FINE_PIXEL;
    ctx.fillStyle = grassColors[i % grassColors.length];
    // The bottom half stands straight. The top half leans over.
    ctx.fillRect(x, groundY - bladeHeight / 2, FINE_PIXEL, bladeHeight / 2);
    ctx.fillRect(x + lean, groundY - bladeHeight, FINE_PIXEL, bladeHeight / 2);
  }
}

// A grass tuft 10 steps wide. Its box takes in the dark patch and the blades (see drawGrassTuft).
export function makeGrassTuftModel(name, x, y) {
  const box = { left: x - 8, top: y - 4, width: 16, height: 6 };
  return makeModel(name, box, (colors) => drawGrassTuft(x, y, 10, colors.grassTuft));
}
