// Fog: a haze in front of the scene. It is thickest at the horizon, so it hides the far mountains
// and the far shore, and thinner near the bottom, where things are close.

import { HEIGHT, HORIZON_Y, VIEW_TOP, WIDTH, ctx } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";

const FOG_COLOR = "#c3c9d0";
// How thick the fog is at the horizon, at the top of the sky and at the bottom edge (0 to 1).
const FOG_AT_HORIZON = 0.7;
const FOG_AT_TOP = 0.35;
const FOG_AT_BOTTOM = 0.15;
// The fog is drawn on the screen, which shows the world from row VIEW_TOP down (see canvas.js).
const SCREEN_HORIZON_Y = HORIZON_Y - VIEW_TOP;

// amount goes from 0 to 1. The fog takes the sky's tint, so it is dark at night.
export function drawFog(amount, skyColors) {
  const color = mixColors(FOG_COLOR, skyColors.tint, skyColors.tintAmount);
  ctx.fillStyle = color;
  // One row per grid step, from the top to the bottom of the screen.
  for (let y = 0; y < HEIGHT; y += 1) {
    let thickness;
    if (y < SCREEN_HORIZON_Y) {
      thickness = FOG_AT_TOP + (FOG_AT_HORIZON - FOG_AT_TOP) * (y / SCREEN_HORIZON_Y);
    } else {
      const share = (y - SCREEN_HORIZON_Y) / (HEIGHT - SCREEN_HORIZON_Y);
      thickness = FOG_AT_HORIZON + (FOG_AT_BOTTOM - FOG_AT_HORIZON) * share;
    }
    ctx.globalAlpha = thickness * amount;
    ctx.fillRect(0, y, WIDTH, 1);
  }
  ctx.globalAlpha = 1;
}
