// The sand of the desert: the near dunes with their wind ripples, and the rows of far dunes.

import { pseudoRandom } from "../../../core/math.js";
import {
  FINE_PIXEL,
  HORIZON_Y,
  SHORE_Y,
  WORLD_HEIGHT,
  ctx,
  toFinePixel,
  worldOffsetX,
} from "../../drawing/canvas.js";
import { mixColors } from "../../drawing/colors.js";
import { metersToSteps } from "../../drawing/sizes.js";

// The wind ripples on the near sand: one random start for each ripple line.
const RIPPLE_SEED = 701;
// The near dunes, far to near: their crest at y, how far it goes up and down, how long its waves are
// (frequency), and the sand color of the slope in front of it.
const NEAR_DUNES = [
  { y: 147, amplitude: 2.5, frequency: 0.045, phase: 0.6, sandIndex: 0 },
  { y: 156, amplitude: 3, frequency: 0.032, phase: 2.1, sandIndex: 1 },
  { y: 166, amplitude: 3.5, frequency: 0.026, phase: 4, sandIndex: 2 },
];
// The far dunes, from the horizon down: how far away each row of crests is, in meters, on the scale
// of sizes.js (the ground at the shore, y 140, is about 60 m away). A dune is about this tall.
const FAR_DUNE_METERS = [2400, 1300, 800, 520, 340, 230, 160, 115, 85];
const DUNE_HEIGHT_METERS = 2.5;
// The scale of sizes.js for the far rows (see far-fields.js): a thing twice as far away stands half as
// far below the horizon.
const NEAR_GROUND_METERS = 60;

// The y of the crest of a near dune at a world x: two waves, so the dunes do not look the same.
function getNearCrestY(dune, worldX) {
  const wave = Math.sin(worldX * dune.frequency + dune.phase);
  const smallWave = Math.sin(worldX * dune.frequency * 2.7 + dune.phase * 1.3);
  return dune.y + dune.amplitude * (wave + 0.35 * smallWave);
}

// The sand in front, from getTopY(x) down: the near dunes, far to near, each with its crest lit where
// it rises to the right and a shaded slip face where it falls, and wind ripples between them. The light
// comes from the left. Everything follows the world x, so the dunes go on into a join.
export function drawNearDunes(colors, fromX, toX, getTopY) {
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const topY = getTopY(x);
    ctx.fillStyle = colors.sand[0];
    ctx.fillRect(x, topY, FINE_PIXEL, WORLD_HEIGHT - topY);
    ctx.fillStyle = colors.sandLight;
    ctx.fillRect(x, topY, FINE_PIXEL, 1);
    let ripplesTopY = topY + 2;
    NEAR_DUNES.forEach((dune) => {
      const crestY = toFinePixel(getNearCrestY(dune, worldX));
      if (crestY < topY + 2) {
        return;
      }
      drawRipples(colors, x, worldX, ripplesTopY, crestY - 1);
      ctx.fillStyle = colors.sand[dune.sandIndex];
      ctx.fillRect(x, crestY, FINE_PIXEL, WORLD_HEIGHT - crestY);
      const fall = getNearCrestY(dune, worldX + FINE_PIXEL) - getNearCrestY(dune, worldX);
      if (fall > 0) {
        // The slip face falls away from the light: the steeper, the deeper its shade.
        ctx.fillStyle = colors.sandShade;
        const depth = Math.min(3, toFinePixel(fall * 14) + FINE_PIXEL);
        ctx.fillRect(x, crestY, FINE_PIXEL, depth);
      } else {
        ctx.fillStyle = colors.sandLight;
        ctx.fillRect(x, crestY, FINE_PIXEL, FINE_PIXEL);
      }
      ripplesTopY = crestY + 3;
    });
    drawRipples(colors, x, worldX, ripplesTopY, WORLD_HEIGHT);
  }
}

// The wind ripples in one fine column from topY to bottomY: thin lines across the sand, a dark one with
// a lit one above it, that wave a little and break now and then. They get further apart nearer to us.
function drawRipples(colors, x, worldX, topY, bottomY) {
  const fineColumn = Math.round(worldX / FINE_PIXEL);
  for (let line = 0; line < 40; line++) {
    const baseY = 141 + line * (1.6 + line * 0.06);
    const y = toFinePixel(baseY + Math.sin(worldX * 0.21 + line * 1.7) * 0.6);
    if (y >= bottomY) {
      return;
    }
    if (y < topY + FINE_PIXEL) {
      continue;
    }
    // pseudoRandom breaks the lines into pieces, the same in every frame.
    if (pseudoRandom(Math.floor(fineColumn / 6) + line * 97, RIPPLE_SEED) < 0.25) {
      continue;
    }
    ctx.fillStyle = colors.ripple;
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.rippleLight;
    ctx.fillRect(x, y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
}

// The y of a far row that is meters away (see sizes.js).
function getFarRowY(meters) {
  return HORIZON_Y + ((SHORE_Y - HORIZON_Y) * NEAR_GROUND_METERS) / meters;
}

// The far dunes from the horizon down to getBottomY(x): rows of crests, each mixed more toward the
// haze the further away it is. Where a crest falls to the right, away from the light, its slip face is
// in the shade: deepest under the top of the dune, and none in the trough. Where it rises, its crest
// is lit. Under the far row, the plain in the haze fills up to the horizon, so no sky shows under it.
// They follow the world x, so they go on into a join.
export function drawFarDunes(colors, fromX, toX, getBottomY) {
  ctx.fillStyle = colors.farSandHaze;
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    ctx.fillRect(x, HORIZON_Y, FINE_PIXEL, Math.max(0, getBottomY(x) - HORIZON_Y));
  }
  FAR_DUNE_METERS.forEach((meters, row) => {
    const rowY = getFarRowY(meters);
    const height = metersToSteps(DUNE_HEIGHT_METERS, rowY);
    const haze = Math.min(1, meters / 2600) * 0.8;
    const sandColor = mixColors(colors.farSand, colors.farSandHaze, haze);
    const shadeColor = mixColors(colors.farSandShade, colors.farSandHaze, haze);
    const lightColor = mixColors(colors.sandLight, colors.farSandHaze, haze);
    for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
      const worldX = x + worldOffsetX;
      const bottomY = getBottomY(x);
      const crestY = toFinePixel(rowY - height * getFarDuneShare(worldX, row));
      if (crestY >= bottomY) {
        continue;
      }
      ctx.fillStyle = sandColor;
      ctx.fillRect(x, crestY, FINE_PIXEL, bottomY - crestY);
      const share = getFarDuneShare(worldX, row);
      if (getFarDuneShare(worldX + FINE_PIXEL, row) < share) {
        const depth = toFinePixel(height * share * 0.7) + FINE_PIXEL;
        ctx.fillStyle = shadeColor;
        ctx.fillRect(x, crestY, FINE_PIXEL, Math.min(bottomY - crestY, depth));
      } else {
        ctx.fillStyle = lightColor;
        ctx.fillRect(x, crestY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  });
}

// How high a far dune stands at a world x, from 0 to 1: humps of different widths in each row.
function getFarDuneShare(worldX, row) {
  const frequency = 0.05 + row * 0.012;
  const wave = Math.sin(worldX * frequency + row * 2.3) + 0.5 * Math.sin(worldX * frequency * 2.3);
  return Math.max(0, wave + 0.6) / 2.1;
}
