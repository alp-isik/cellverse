// The low lamps along a park path.

import { FINE_PIXEL, ctx } from "../drawing/canvas.js";
import { WALK_PATH_TOP_Y } from "./walk-path.js";

// Low path lights on the far side of a park path, about 0.8 m tall (see sizes.js). At night each one
// glows and throws a warm pool of light on the path. The light is not tinted, so it stays bright, like
// the cabin window. Only a season with a pathLightPost color has them (spring and autumn). They stand
// away from the edges of the season, so none vanishes in a slide.
// The places miss the trunks of the front trees and the bench in both seasons.
const PATH_LIGHT_XS = [40, 84, 128, 176, 212, 280];
const PATH_LIGHT_HEIGHT = 6.5;
const PATH_LIGHT_GLOW = "#ffd88a";

export function drawPathLights(colors) {
  if (colors.pathLightPost === undefined) {
    return;
  }
  const baseY = WALK_PATH_TOP_Y;
  PATH_LIGHT_XS.forEach((x) => {
    ctx.fillStyle = colors.pathLightPost;
    ctx.fillRect(x, baseY - PATH_LIGHT_HEIGHT, 1, PATH_LIGHT_HEIGHT);
    ctx.fillRect(x - FINE_PIXEL, baseY - PATH_LIGHT_HEIGHT - FINE_PIXEL, 2, FINE_PIXEL);
    if (colors.nightShare <= 0) {
      return;
    }
    // The lamp under the cap, a faint halo, and the pool of light on the path, wider in the middle.
    ctx.fillStyle = PATH_LIGHT_GLOW;
    ctx.globalAlpha = colors.nightShare;
    ctx.fillRect(x, baseY - PATH_LIGHT_HEIGHT, 1, FINE_PIXEL * 2);
    ctx.globalAlpha = colors.nightShare * 0.25;
    ctx.fillRect(x - 1, baseY - PATH_LIGHT_HEIGHT - FINE_PIXEL, 3, 2);
    ctx.globalAlpha = colors.nightShare * 0.2;
    ctx.fillRect(x - 3, baseY, 7, FINE_PIXEL);
    ctx.fillRect(x - 5, baseY + FINE_PIXEL, 11, 3);
    ctx.fillRect(x - 3, baseY + 3 + FINE_PIXEL, 7, FINE_PIXEL);
    ctx.globalAlpha = 1;
  });
}
