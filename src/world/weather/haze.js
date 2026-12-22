// The haze of a hot day: a warm, pale veil over the sky near the horizon and the far land. The air
// over hot ground holds dust and shimmers, so the far land fades and the sky turns pale near the
// horizon. A scene with haze has haze (its color) and hazeStrength (0 to 1) in its colors: the desert
// and the dry hills. The haze shows by day and goes at night, so the night sky stays clear. It is
// drawn in every frame, after the cached land and before the front trees, and the joins draw it too
// (drawJoinHaze), so it fades from one scene to the next.

import { HORIZON_Y, WIDTH, ctx } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { easeInOut } from "../../core/math.js";

// The haze reaches this many grid steps above the horizon and below it. It is thickest at the
// horizon.
const HAZE_ABOVE = 34;
const HAZE_BELOW = 10;
// The haze is drawn in bands of this many grid steps, one fill each.
const BAND_HEIGHT = 1;

// How thick the haze is at y, as a share of its strength: thin high in the sky, full at the horizon,
// and thin again on the land nearer to us.
function getHazeShareAt(y) {
  if (y < HORIZON_Y) {
    const share = (y - (HORIZON_Y - HAZE_ABOVE)) / HAZE_ABOVE;
    return share * share;
  }
  return 1 - (y - HORIZON_Y) / HAZE_BELOW;
}

// How thick the haze of a color set is now: its strength by day, none at night. 0 for a scene with
// no haze.
function getHazeStrength(colors) {
  if (colors.hazeStrength === undefined) {
    return 0;
  }
  return colors.hazeStrength * (1 - colors.nightShare);
}

// The haze of a scene, from fromX to toX.
export function drawHaze(colors, fromX = 0, toX = WIDTH) {
  const strength = getHazeStrength(colors);
  if (strength === 0) {
    return;
  }
  ctx.fillStyle = colors.haze;
  for (let y = HORIZON_Y - HAZE_ABOVE; y < HORIZON_Y + HAZE_BELOW; y += BAND_HEIGHT) {
    ctx.globalAlpha = strength * getHazeShareAt(y);
    ctx.fillRect(fromX, y, toX - fromX, BAND_HEIGHT);
  }
  ctx.globalAlpha = 1;
}

// The haze of a join, width grid steps wide, from the haze of the left scene to the haze of the right
// scene. A scene with no haze has none, so the haze fades out toward it. Each band is one fill with a
// gradient from left to right, slow at both ends, like the fade of the join itself (see joins.js).
export function drawJoinHaze(leftColors, rightColors, width) {
  const leftStrength = getHazeStrength(leftColors);
  const rightStrength = getHazeStrength(rightColors);
  if (leftStrength === 0 && rightStrength === 0) {
    return;
  }
  // A side with no haze takes the color of the other side, so only the strength fades.
  let leftColor = leftColors.haze;
  let rightColor = rightColors.haze;
  if (leftStrength === 0) {
    leftColor = rightColor;
  }
  if (rightStrength === 0) {
    rightColor = leftColor;
  }
  for (let y = HORIZON_Y - HAZE_ABOVE; y < HORIZON_Y + HAZE_BELOW; y += BAND_HEIGHT) {
    const bandShare = getHazeShareAt(y);
    const fade = ctx.createLinearGradient(0, 0, width, 0);
    for (let step = 0; step <= 8; step++) {
      const share = easeInOut(step / 8);
      const color = mixColors(leftColor, rightColor, share);
      const alpha = bandShare * (leftStrength + (rightStrength - leftStrength) * share);
      fade.addColorStop(step / 8, toRgba(color, alpha));
    }
    ctx.fillStyle = fade;
    ctx.fillRect(0, y, width, BAND_HEIGHT);
  }
}

// A "#rrggbb" color with an alpha, for a gradient stop.
function toRgba(color, alpha) {
  const red = parseInt(color.slice(1, 3), 16);
  const green = parseInt(color.slice(3, 5), 16);
  const blue = parseInt(color.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
