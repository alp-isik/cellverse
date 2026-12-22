// Grass: the meadow ground, thin blades scattered over it, and tufts.

import { FINE_PIXEL, PIXELS_PER_STEP, WORLD_HEIGHT, ctx } from "../drawing/canvas.js";
import { makeModel } from "../drawing/models.js";
import { getPointsInStrip } from "../drawing/points.js";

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

// The grass blades and the flowers of a meadow or a lawn. Each flower is a colored dot on a green
// stem.
export function drawMeadowDetails(colors, blades, flowerPoints) {
  drawGrassBlades(blades, colors.grassTuft);

  flowerPoints.forEach((flower, i) => {
    ctx.fillStyle = colors.grass;
    ctx.fillRect(flower.x, flower.y + 1, 1, 1);
    ctx.fillStyle = colors.flowers[i % colors.flowers.length];
    ctx.fillRect(flower.x, flower.y, 1, 1);
  });
}

// The grass blades and the flowers of a scene go on into a join (see getPointsInStrip).
export function drawMeadowDetailsInStrip(colors, blades, flowerPoints, fromX, toX, getGroundTopY) {
  drawMeadowDetails(
    colors,
    getPointsInStrip(blades, fromX, toX, getGroundTopY),
    getPointsInStrip(flowerPoints, fromX, toX, getGroundTopY),
  );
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

// A meadow or lawn from fromX to toX, down to the bottom: a light top edge that catches the light, then
// 3 shades that get darker toward the front. getTopY gives the top edge at x. A join passes its own,
// so the edges of two scenes meet.
export function drawMeadowGround(colors, fromX, toX, getTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
    ctx.fillStyle = colors.meadowLight;
    ctx.fillRect(x, topY, FINE_PIXEL, 1);
    ctx.fillStyle = colors.meadow[0];
    ctx.fillRect(x, topY + 1, FINE_PIXEL, WORLD_HEIGHT - topY);
    ctx.fillStyle = colors.meadow[1];
    ctx.fillRect(x, topY + 12, FINE_PIXEL, WORLD_HEIGHT);
    ctx.fillStyle = colors.meadow[2];
    ctx.fillRect(x, topY + 30, FINE_PIXEL, WORLD_HEIGHT);
  }
}

// A grass tuft 10 steps wide. Its box takes in the dark patch and the blades (see drawGrassTuft).
export function makeGrassTuftModel(name, x, y) {
  const box = { left: x - 8, top: y - 4, width: 16, height: 6 };
  return makeModel(name, box, (colors) => drawGrassTuft(x, y, 10, colors.grassTuft));
}
