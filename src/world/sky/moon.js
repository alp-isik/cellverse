// The moon: its phase from the date, its shape in the sky, and how much light it gives.
// The phase goes from 0 (new moon) through 0.5 (full moon) to 1 (the next new moon).
// A growing moon is lit on the right in the north half of the Earth, and on the left in the south.

import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { drawCircle } from "../drawing/shapes.js";
import { getWeatherLook } from "../weather/weather.js";
import { place } from "../../place/place.js";

export const MOON_RADIUS = 10;
const MOON_COLOR = "#f2ecd8";
const MOON_SPOT_COLOR = "#d8d0b8";

// A known new moon (6 January 2000, 18:14 UTC), and the days from one new moon to the next.
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAYS_PER_MOON_CYCLE = 29.530588853;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// A full moon makes the night this much less dark, and a new moon this much darker (see tintAmount
// in sky-colors.js). Half of it each way.
const MOON_NIGHT_BRIGHTNESS = 0.1;

export function getMoonPhase(date) {
  const daysSinceNewMoon = (date.getTime() - KNOWN_NEW_MOON) / MS_PER_DAY;
  const cycles = daysSinceNewMoon / DAYS_PER_MOON_CYCLE;
  return cycles - Math.floor(cycles);
}

// How much of the moon is lit: 0 at a new moon, 0.5 at a half moon, 1 at a full moon.
export function getMoonLight(phase) {
  return (1 - Math.cos(phase * 2 * Math.PI)) / 2;
}

// Adds the light of the sun or the moon to the sky colors. lightStrength is 1 for the sun, and for
// the moon the share of it that is lit. The reflection on the water uses it (see drawReflection).
// A fuller moon also makes a clear night a bit less dark. The lights (lighthouse, windows) do not
// change, because they use starBrightness to know it is dark.
export function addMoonToSky(
  skyColors,
  moonPhase,
  isSunUpNow,
  cloudCover = getWeatherLook().cloudCover,
) {
  if (isSunUpNow) {
    return { ...skyColors, lightStrength: 1 };
  }
  const moonLight = getMoonLight(moonPhase);
  // starBrightness is 1 at night and fades at dusk and dawn, so the moon counts most at night.
  const nightShare = skyColors.starBrightness;
  // Clouds hide the moon, so under a full cover the moon does not change the night (see weather.js).
  const clearShare = 1 - cloudCover;
  const brightness = (moonLight - 0.5) * MOON_NIGHT_BRIGHTNESS * nightShare * clearShare;
  return {
    ...skyColors,
    lightStrength: moonLight,
    tintAmount: skyColors.tintAmount - brightness,
  };
}

// True when the moon is lit on its right side. In the north half of the Earth, a growing moon
// (before the full moon) is lit on the right and a shrinking moon on the left. In the south it is the
// other way around.
export function isMoonLitOnRight(phase) {
  let isLitOnRight = phase < 0.5;
  if (place.latitude < 0) {
    isLitOnRight = !isLitOnRight;
  }
  return isLitOnRight;
}

// Adds the lit part of the moon to the current path, one row at a time. The rows match the rows
// of drawCircle. In each row, the lit share is the same as the lit share of the whole moon.
function addLitMoonRows(position, phase) {
  const litShare = getMoonLight(phase);
  const roundedRadius = MOON_RADIUS + 0.25;
  for (let dy = -MOON_RADIUS; dy <= MOON_RADIUS; dy += FINE_PIXEL) {
    const halfWidth = toFinePixel(Math.sqrt(roundedRadius * roundedRadius - dy * dy));
    const rowWidth = halfWidth * 2 + FINE_PIXEL;
    const litWidth = toFinePixel(rowWidth * litShare);
    let leftX = position.x - halfWidth;
    if (isMoonLitOnRight(phase)) {
      leftX = leftX + rowWidth - litWidth;
    }
    ctx.rect(leftX, position.y + dy, litWidth, FINE_PIXEL);
  }
}

// Draws the moon in its phase: the whole moon with its spots, cut to the lit part.
// A new moon has no lit part, so nothing shows.
export function drawMoon(position, phase) {
  ctx.save();
  ctx.beginPath();
  addLitMoonRows(position, phase);
  ctx.clip();
  ctx.fillStyle = MOON_COLOR;
  drawCircle(position.x, position.y, MOON_RADIUS);
  ctx.fillStyle = MOON_SPOT_COLOR;
  ctx.fillRect(position.x - 4, position.y - 3, 3, 2);
  ctx.fillRect(position.x + 2, position.y + 2, 2, 2);
  ctx.fillRect(position.x - 1, position.y + 5, 2, 1);
  ctx.restore();
}
