// Snow: flakes that drift down in front of everything, in any season. In a long snowfall, the snow
// settles: the ground turns white, a bit more each few minutes.

import { getWorldSeconds } from "../../core/time.js";
import { FINE_PIXEL, HEIGHT } from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { makeRandomPoints } from "../drawing/math.js";
import { drawFallingThings } from "../drawing/falling.js";
import { getTestWeatherKind, getWeatherLook } from "./weather.js";

// The most flakes, for heavy snow (amount 1).
const MAX_SNOWFLAKES = 130;
const snowflakes = makeRandomPoints(MAX_SNOWFLAKES, 0, HEIGHT, 701);
const SNOW_COLOR = "#ffffff";

// amount goes from 0 to 1. The flakes take a little of the sky's tint, so they are grey at night.
export function drawSnow(amount, skyColors, time) {
  const flakeCount = Math.round(MAX_SNOWFLAKES * amount);
  const color = mixColors(SNOW_COLOR, skyColors.tint, skyColors.tintAmount * 0.6);
  drawFallingThings(snowflakes.slice(0, flakeCount), time, {
    colors: [color],
    size: FINE_PIXEL,
    fallSpeed: 8,
    // drawFallingThings makes it stronger with the wind.
    windSpeed: 2,
    swayWidth: 2,
    bottomY: HEIGHT,
  });
}

// The ground turns toward this white, at most MOST_SETTLED_SNOW of the way, after SNOW_SETTLE_MINUTES
// of snowfall.
const SETTLED_SNOW_COLOR = "#f4f8fc";
const MOST_SETTLED_SNOW = 0.7;
const SNOW_SETTLE_MINUTES = 30;
// When the snowfall started, in world seconds (see time.js), or null while it does not snow. The snow
// settles on the world clock, so it settles faster on a fast day and not while paused.
let snowStartTime = null;

// How white the ground is from settled snow, from 0 to MOST_SETTLED_SNOW, in tenths, so the cached land
// is drawn again only a few times. A test snow (?weather=snow) counts as a long snowfall.
function getSettledSnowShare() {
  if (getWeatherLook().snow === 0) {
    snowStartTime = null;
    return 0;
  }
  if (getTestWeatherKind() !== null) {
    return MOST_SETTLED_SNOW;
  }
  if (snowStartTime === null) {
    snowStartTime = getWorldSeconds();
  }
  const minutes = (getWorldSeconds() - snowStartTime) / 60;
  const share = Math.min(1, minutes / SNOW_SETTLE_MINUTES) * MOST_SETTLED_SNOW;
  return Math.round(share * 10) / 10;
}

// A copy of a season's colors with its ground colors (see groundColorNames in scenes.js) turned toward
// white by the settled snow. Without settled snow, it is the colors themselves.
export function addSettledSnow(colors, groundColorNames) {
  const share = getSettledSnowShare();
  if (share === 0 || groundColorNames.length === 0) {
    return colors;
  }
  const snowyColors = { ...colors };
  for (const name of groundColorNames) {
    const value = colors[name];
    if (Array.isArray(value)) {
      snowyColors[name] = value.map((color) => mixColors(color, SETTLED_SNOW_COLOR, share));
    } else {
      snowyColors[name] = mixColors(value, SETTLED_SNOW_COLOR, share);
    }
  }
  return snowyColors;
}
