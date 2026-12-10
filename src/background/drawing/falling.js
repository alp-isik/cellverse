// Things that fall from the sky: snow, leaves and petals.

import { FINE_PIXEL, HEIGHT, WIDTH, ctx, toFinePixel } from "./canvas.js";
import { wrap } from "./math.js";
import { getWindStrength } from "../weather/wind.js";

// Snow, leaves or petals that fall down and come back at the top.
// settings: colors, size (in grid steps), fallSpeed, windSpeed (sideways), swayWidth (side to side).
// A stronger wind blows them further sideways (see weather/wind.js).
export function drawFallingThings(things, time, settings) {
  const windSpeed = settings.windSpeed * getWindStrength();
  things.forEach((thing, i) => {
    // Some fall a little faster than others.
    const fallSpeed = settings.fallSpeed * (1 + (i % 3) * 0.3);
    const y = (thing.y + time * fallSpeed) % HEIGHT;
    const sway = Math.sin(time * 1.5 + i) * settings.swayWidth;
    const x = wrap(thing.x + time * windSpeed + sway, WIDTH);
    // Every fourth one is a little bigger.
    let size = settings.size;
    if (i % 4 === 0) {
      size += FINE_PIXEL;
    }

    ctx.fillStyle = settings.colors[i % settings.colors.length];
    ctx.fillRect(toFinePixel(x), toFinePixel(y), size, size);
  });
}
