// The northern lights: on winter nights, one green belt of light bends across the sky like a ribbon,
// with a bright lower edge, thin rays going up, and a faint purple top. The rays flicker slowly.
// Clouds hide them like the stars (see frame-loop.js).
// They are seen only near the poles: far in the north, and as the southern lights far in the south.
// They are drawn in strips one fine pixel wide, on the pixel grid like the rest of the scene.

import { FINE_PIXEL, ctx, toFinePixel, WIDTH } from "../drawing/canvas.js";
import { pseudoRandom } from "../../core/math.js";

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

// The belt is drawn in strips one fine pixel wide, so the rays are thin.
const STRIP_WIDTH = FINE_PIXEL;

// The lower edge of the belt at x: one long curve across the whole sky that bends like a ribbon,
// and slowly changes its bends over time.
function getBeltEdgeY(x, time) {
  const bigBend = Math.sin(x * 0.017 + time * 0.03) * 9;
  const smallBend = Math.sin(x * 0.047 - time * 0.05) * 4;
  return CURTAIN_EDGE_Y + bigBend + smallBend;
}

// How bright the belt is at x, from about 0.3 to 1. It never goes to 0, so the belt stays one piece.
// Where the ribbon bends steeply, we look along a fold of the curtain, so it is brighter there.
function getBeltBrightness(x, time) {
  const slowWave = 0.65 + 0.35 * Math.sin(x * 0.021 + time * 0.06);
  const slope = Math.abs(getBeltEdgeY(x + 1, time) - getBeltEdgeY(x, time));
  const fold = Math.min(1.4, 1 + slope * 0.6);
  return Math.min(1, slowWave * fold * 0.8);
}

// Each thin ray reaches its own height above the edge and flickers slowly: its height and brightness
// change a little over a few seconds, like the real thing. pseudoRandom gives each ray its own pace.
function getRay(stripIndex, time) {
  const pace = 0.3 + pseudoRandom(stripIndex, 91) * 0.5;
  const start = pseudoRandom(stripIndex, 92) * 6.3;
  const flicker = 0.5 + 0.5 * Math.sin(time * pace + start);
  const length = 0.55 + 0.3 * pseudoRandom(stripIndex, 93) + 0.15 * flicker;
  return { length, brightness: 0.6 + 0.4 * flicker };
}

// brightness goes from 0 (none) to 1: how dark and clear the night is.
// One connected belt across the sky, like a curtain or a ribbon that bends, with thin rays going up.
export function drawNorthernLights(time, brightness) {
  for (let x = 0; x < WIDTH; x += STRIP_WIDTH) {
    const stripIndex = Math.round(x / STRIP_WIDTH);
    const ray = getRay(stripIndex, time);
    const stripBrightness = getBeltBrightness(x, time) * ray.brightness * brightness * MAX_OPACITY;
    const edgeY = toFinePixel(getBeltEdgeY(x, time));
    const height = toFinePixel(CURTAIN_HEIGHT * ray.length);

    // From the top down: a faint purple top, the green body getting stronger, and the bright edge.
    // The borders between the parts are on whole fine pixels, so the edges stay sharp.
    const topY = edgeY - height;
    const bodyY = toFinePixel(edgeY - height * 0.7);
    const strongY = toFinePixel(edgeY - height * 0.35);
    ctx.globalAlpha = stripBrightness * 0.3;
    ctx.fillStyle = LIGHT_TOP_COLOR;
    ctx.fillRect(x, topY, STRIP_WIDTH, bodyY - topY);
    ctx.globalAlpha = stripBrightness * 0.45;
    ctx.fillStyle = LIGHT_BODY_COLOR;
    ctx.fillRect(x, bodyY, STRIP_WIDTH, strongY - bodyY);
    ctx.globalAlpha = stripBrightness * 0.75;
    ctx.fillRect(x, strongY, STRIP_WIDTH, edgeY - 1 - strongY);
    ctx.globalAlpha = stripBrightness;
    ctx.fillStyle = LIGHT_EDGE_COLOR;
    ctx.fillRect(x, edgeY - 1, STRIP_WIDTH, 1);
  }
  ctx.globalAlpha = 1;
}
