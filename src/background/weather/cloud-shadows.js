// Cloud shadows: each cloud in the sky throws a faint dark oval on the ground in front of the shore,
// and the oval drifts with its cloud. Only in sunlight: none at night, and none under a full cloud
// cover, where the light has no direction. They are drawn in front of the world, so a shadow also
// falls over the trees under it.

import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { getCloudBottoms } from "../sky/sky.js";

const SHADOW_COLOR = "#1c2a3a";
const SHADOW_OPACITY = 0.14;
// The clouds fly between y 28 and y 70. The shore is at y 140 in every season.
// A higher cloud is further away, so its shadow falls further back, nearer the shore, and is flatter.
const HIGHEST_CLOUD_Y = 28;
const FURTHEST_SHADOW_Y = 148;
const SHADOW_DROP_PER_STEP = 0.55;

export function drawCloudShadows(skyColors, time) {
  if (skyColors.isLightHidden === true) {
    return;
  }
  // starBrightness is 0 by day and 1 at night. Clouds and fog dim the sun (lightVisibility).
  const sunShare = (1 - skyColors.starBrightness) * skyColors.lightVisibility;
  if (sunShare <= 0) {
    return;
  }
  ctx.fillStyle = SHADOW_COLOR;
  ctx.globalAlpha = SHADOW_OPACITY * sunShare;
  getCloudBottoms(time).forEach((cloud) => {
    const nearness = cloud.y - HIGHEST_CLOUD_Y;
    const centerX = (cloud.left + cloud.right) / 2;
    const centerY = FURTHEST_SHADOW_Y + nearness * SHADOW_DROP_PER_STEP;
    const halfWidth = (cloud.right - cloud.left) / 2 + 6;
    const halfHeight = 2 + nearness * 0.06;
    drawOval(centerX, centerY, halfWidth, halfHeight);
  });
  ctx.globalAlpha = 1;
}

// A flat oval, one row of fine pixels at a time, so its edge stays sharp like the rest of the scene.
function drawOval(centerX, centerY, halfWidth, halfHeight) {
  for (let dy = -halfHeight; dy <= halfHeight; dy += FINE_PIXEL) {
    const rowHalfWidth = halfWidth * Math.sqrt(1 - (dy / halfHeight) * (dy / halfHeight));
    const left = toFinePixel(centerX - rowHalfWidth);
    const width = toFinePixel(rowHalfWidth * 2);
    ctx.fillRect(left, toFinePixel(centerY + dy), width, FINE_PIXEL);
  }
}
