// The far view: two rows of mountains along the horizon, and the lake in front of them.

import { FINE_PIXEL, HEIGHT, HORIZON_Y, WIDTH, ctx, setLandVariant, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawBands } from "./shapes.js";
import { drawReflection } from "../sky/sky.js";
import { drawRainRings } from "../weather/rain.js";

// Two rows of mountains. The far row is taller and sits behind the near row.
// height is the middle height in grid steps. The two waves make the peaks. offset moves the peaks sideways.
// snowLine: mountain parts higher than this get snow.
// The colors the mountains mix in for the light side, the shade and the shaded snow.
// Each season with mountains puts them in its own colors, so the sky's tint darkens them at night,
// like every other color. Without the tint, the night mountains got pale, grey snow and light strokes.
export const MOUNTAIN_HELPER_COLORS = {
  mountainLight: "#ffffff",
  mountainShade: "#1a1a40",
  mountainSnowShade: "#7d8fc0",
};

// 2026-11-20: all numbers made about 25% bigger, so the mountains stand taller.
export const FAR_MOUNTAINS = { height: 25, bigWave: 10, smallWave: 4, offset: 2, snowLine: 31 };
export const NEAR_MOUNTAINS = { height: 18, bigWave: 10, smallWave: 5, offset: 0, snowLine: 20 };

// How tall the mountains stand at the shown place, as a share of their full height (see
// getMountainShare in world/land.js). Low hills have no snow, because they stay under the snow line.
let placeMountainShare = 1;

export function setPlaceMountainShare(share) {
  if (share === placeMountainShare) {
    return;
  }
  placeMountainShare = share;
  setLandVariant("mountains " + share);
}

// Returns the exact height, not rounded, so the slope check below stays correct on gentle slopes.
function getMountainHeight(range, x) {
  const bigWave = Math.sin(x * 0.03 + range.offset) * range.bigWave;
  const smallWave = Math.sin(x * 0.11 + range.offset) * range.smallWave;
  return (range.height + bigWave + smallWave) * placeMountainShare;
}

// How wide one gully is, in grid steps.
const GULLY_WIDTH = 3;

// Returns how high the snow starts, in grid steps above the horizon.
// In some gullies the snow reaches further down in a V shape: wide at the top, pointed at the bottom,
// like snow in the gullies of a real mountain.
function getSnowLineHeight(range, x) {
  const gully = Math.floor(x / GULLY_WIDTH);
  const placeInGully = x / GULLY_WIDTH - gully;
  const distanceFromMiddle = Math.abs(placeInGully - 0.5) * 2;
  const streak = Math.pow(pseudoRandom(gully, range.offset), 3) * 9 * (1 - distanceFromMiddle);
  const wave = Math.sin(x * 0.5 + range.offset) * 1.5;
  return range.snowLine - streak + wave;
}

// Draws a row of mountains along the horizon. Draw the far row first, in a paler color,
// because far things look paler. snowColor paints snow on the high parts. Pass null for no snow.
// The light comes from the top left, so where the mountain goes up to the right, that side
// faces the light and gets a lighter color. Where it goes down, it is in shade.
// The shape comes from the world x (worldOffsetX), so it goes on across the whole world.
// fromX and toX limit the mountains to a part of the width.
// getHeightShare(x) gives how much of its height the range has at x, from 0 to 1. A join next to
// the sea passes it, so the mountains sink into the sea. Without it, the range has its full height.
// helpers: the season's colors with MOUNTAIN_HELPER_COLORS in them.
export function drawMountains(range, color, snowColor, helpers, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  const lightColor = mixColors(color, helpers.mountainLight, 0.2);
  const shadeColor = mixColors(color, helpers.mountainShade, 0.18);
  let snowShadeColor = null;
  if (snowColor !== null) {
    snowShadeColor = mixColors(snowColor, helpers.mountainSnowShade, 0.35);
  }

  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const exactHeight = getMountainHeight(range, worldX) * getHeightShare(x);
    const nextHeight = getMountainHeight(range, worldX + FINE_PIXEL) * getHeightShare(x + FINE_PIXEL);
    const isFacingLight = nextHeight > exactHeight;
    const height = toFinePixel(exactHeight);
    const topY = HORIZON_Y - height;

    if (isFacingLight) {
      ctx.fillStyle = lightColor;
    } else {
      ctx.fillStyle = shadeColor;
    }
    ctx.fillRect(x, topY, FINE_PIXEL, height);

    const snowDepth = toFinePixel(height - getSnowLineHeight(range, worldX));
    if (snowColor !== null && snowDepth > 0) {
      if (isFacingLight) {
        ctx.fillStyle = snowColor;
      } else {
        ctx.fillStyle = snowShadeColor;
      }
      ctx.fillRect(x, topY, FINE_PIXEL, snowDepth);
    }
  }

  drawMountainStrokes(range, color, snowShadeColor, helpers, fromX, toX, getHeightShare);
}

// Short strokes along the slopes, like marker strokes: lighter on the sunny side, darker in the shade.
// In the snow they are blue-grey, like rock showing through. snowStrokeColor is null for no snow.
function drawMountainStrokes(range, color, snowStrokeColor, helpers, fromX, toX, getHeightShare) {
  const lightStrokeColor = mixColors(color, helpers.mountainLight, 0.4);
  const shadeStrokeColor = mixColors(color, helpers.mountainShade, 0.35);

  for (let x = Math.ceil(fromX); x < toX; x += 1) {
    const worldX = x + worldOffsetX;
    const exactHeight = getMountainHeight(range, worldX) * getHeightShare(x);
    const nextHeight = getMountainHeight(range, worldX + FINE_PIXEL) * getHeightShare(x + FINE_PIXEL);
    const isFacingLight = nextHeight > exactHeight;
    const topY = HORIZON_Y - exactHeight;
    const snowBottomY = HORIZON_Y - getSnowLineHeight(range, worldX);

    // Start 2 steps below the top, so no stroke pokes out over the edge. Stop 1 step above the
    // horizon: a stroke goes 1 step down, so it never reaches the water.
    for (let y = Math.ceil(topY) + 2; y < HORIZON_Y - 1; y += 1) {
      // pseudoRandom keeps the strokes in the same places in every frame.
      if (pseudoRandom(worldX + range.offset * 50, y) < 0.82) {
        continue;
      }

      // On the sunny side the slope goes up to the right, so the stroke does too.
      let stepY = FINE_PIXEL;
      ctx.fillStyle = shadeStrokeColor;
      if (isFacingLight) {
        stepY = -FINE_PIXEL;
        ctx.fillStyle = lightStrokeColor;
      }
      if (snowStrokeColor !== null && y < snowBottomY) {
        ctx.fillStyle = snowStrokeColor;
      }
      for (let k = 0; k < 3; k++) {
        ctx.fillRect(x + k * FINE_PIXEL, y + k * stepY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
}

// Water bands from the horizon down to bandsBottomY, as in the scene, and then the last band
// on down to the bottom edge. In a join the ground can start lower than in the season itself,
// so the water must go on below it.
export function drawWaterDownToBottom(waterColors, bandsBottomY, fromX, toX) {
  drawBands(waterColors, HORIZON_Y, bandsBottomY, fromX, toX);
  ctx.fillStyle = waterColors[waterColors.length - 1];
  ctx.fillRect(fromX, bandsBottomY, toX - fromX, HEIGHT - bandsBottomY);
}

// A lake between the far shore and the ground in front. Short light lines drift on the water,
// and the sun or moon shines on it. shines come from makeRandomPoints. bottomY is in grid steps.
export function drawLake(waterColors, shineColor, shines, time, sky, bottomY) {
  drawBands(waterColors, HORIZON_Y, bottomY);

  ctx.fillStyle = shineColor;
  shines.forEach((shine, i) => {
    const drift = Math.round(Math.sin(time * 0.6 + i) * 2);
    ctx.fillRect(shine.x + drift, shine.y, shine.length, 1);
  });

  drawReflection(sky, HORIZON_Y, bottomY, time);
  drawRainRings(HORIZON_Y, bottomY, time, sky);
}

// The points of a season's ground details (like flowers or fallen leaves), for a strip of a join from
// fromX to toX, in the season's own x: the points with an x from 0 up to the strip's width, moved into
// the strip, and only those below the ground edge (getGroundTopY), so none lie on the water.
export function getPointsInStrip(points, fromX, toX, getGroundTopY) {
  const width = toX - fromX;
  return points
    .filter((point) => point.x < width)
    .map((point) => ({ ...point, x: point.x + fromX }))
    .filter((point) => point.y >= getGroundTopY(point.x) + 2);
}
