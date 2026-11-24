// The northern lights: on winter nights, green curtains of light wave slowly across the sky, with a
// bright lower edge and a faint purple top. Clouds hide them like the stars (see main.js).
// They are seen only near the poles: far in the north, and as the southern lights far in the south.
// They are drawn in columns one grid step wide, so they look like the rest of the pixel art.

import { ctx, toFinePixel, WIDTH } from "../drawing/canvas.js";

const LIGHT_EDGE_COLOR = "#7dffb8";
const LIGHT_BODY_COLOR = "#2fd98a";
const LIGHT_TOP_COLOR = "#9a6cff";
// The lower edge of the curtains is around this height, and they reach about this far up.
const CURTAIN_EDGE_Y = 46;
const CURTAIN_HEIGHT = 22;
// The most the curtains show, at full darkness and a clear sky.
const MAX_OPACITY = 0.55;
// The lights are seen at this many degrees or more from the equator, north or south.
const AURORA_LATITUDE = 55;

// True for a place where the northern (or southern) lights are seen, like Oslo or Tromsø, but not Ankara.
export function isAuroraPlace(latitude) {
  if (Math.abs(latitude) >= AURORA_LATITUDE) {
    return true;
  }
  return false;
}

// How bright the curtains are at x, from 0 to 1. Two slow waves make 2 or 3 curtains with dark gaps
// between them, and the curtains drift and pulse over time.
function getCurtainBrightness(x, time) {
  const curtains = 0.5 + 0.5 * Math.sin(x * 0.028 + time * 0.07);
  const ripple = 0.6 + 0.4 * Math.sin(x * 0.11 - time * 0.5);
  return Math.max(0, curtains * 1.4 - 0.4) * ripple;
}

// brightness goes from 0 (none) to 1: how dark and clear the night is.
export function drawNorthernLights(time, brightness) {
  for (let x = 0; x < WIDTH; x += 1) {
    const columnBrightness = getCurtainBrightness(x, time) * brightness * MAX_OPACITY;
    if (columnBrightness <= 0.02) {
      continue;
    }
    // The lower edge waves up and down along the sky, and the height of each column varies a bit.
    const edgeY = toFinePixel(CURTAIN_EDGE_Y + Math.sin(x * 0.04 + time * 0.12) * 7 + Math.sin(x * 0.013) * 5);
    const height = toFinePixel(CURTAIN_HEIGHT * (0.7 + 0.3 * Math.sin(x * 0.09 + time * 0.3)));

    // From the top down: a faint purple top, the green body getting stronger, and the bright edge.
    // The borders between the parts are on whole fine pixels, so the edges stay sharp.
    const topY = edgeY - height;
    const bodyY = toFinePixel(edgeY - height * 0.7);
    const strongY = toFinePixel(edgeY - height * 0.35);
    ctx.globalAlpha = columnBrightness * 0.35;
    ctx.fillStyle = LIGHT_TOP_COLOR;
    ctx.fillRect(x, topY, 1, bodyY - topY);
    ctx.globalAlpha = columnBrightness * 0.45;
    ctx.fillStyle = LIGHT_BODY_COLOR;
    ctx.fillRect(x, bodyY, 1, strongY - bodyY);
    ctx.globalAlpha = columnBrightness * 0.75;
    ctx.fillRect(x, strongY, 1, edgeY - 1 - strongY);
    ctx.globalAlpha = columnBrightness;
    ctx.fillStyle = LIGHT_EDGE_COLOR;
    ctx.fillRect(x, edgeY - 1, 1, 1);
  }
  ctx.globalAlpha = 1;
}
