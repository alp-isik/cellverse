// The far view: two rows of mountains along the horizon.

import {
  FINE_PIXEL,
  HORIZON_Y,
  WIDTH,
  ctx,
  drawWithTintShare,
  toFinePixel,
  worldOffsetX,
} from "../drawing/canvas.js";
import { MOONLIT_TINT_SHARE, mixColors } from "../drawing/colors.js";
import { easeInOut, pseudoRandom } from "../../core/math.js";

// The colors the mountains mix in for the light side, the shade and the shaded snow.
// Each season with mountains puts them in its own colors, so the sky's tint darkens them at night,
// like every other color. Without the tint, the night mountains got pale, grey snow and light strokes.
export const MOUNTAIN_HELPER_COLORS = {
  mountainLight: "#ffffff",
  mountainShade: "#1a1a40",
  mountainSnowShade: "#7d8fc0",
};

// Two rows of mountains: the far row is taller and sits behind the near row. height is the middle
// height in grid steps. The two waves make the peaks. offset moves them sideways. Snow above snowLine.
// In a season with snow on the ground, the forest grows up to treeLine. snowHaze and forestHaze mix
// the mountain color into the snow and the forest: more in the far row, so the air between makes it
// paler and the two rows separate.
export const FAR_MOUNTAINS = {
  height: 25,
  bigWave: 10,
  smallWave: 4,
  offset: 2,
  snowLine: 31,
  treeLine: 27,
  snowHaze: 0.3,
  forestHaze: 0.75,
};
const NEAR_MOUNTAINS = {
  height: 18,
  bigWave: 10,
  smallWave: 5,
  offset: 0,
  snowLine: 20,
  treeLine: 19,
  snowHaze: 0,
  forestHaze: 0.4,
};

// How tall the mountains stand at the shown place, as a share of their full height (see
// getMountainShare in place/land.js). Low hills have no snow cap, because they stay under the snow
// line. In a snowy winter they are white and covered with forest, under the tree line.
// frame-loop.js sets it in each frame, and puts it in the cache key (setLandVariant in canvas.js).
let placeMountainShare = 1;

export function setPlaceMountainShare(share) {
  placeMountainShare = share;
}

// The share of the full height, for a scene with its own far land, like the mesas of the desert.
export function getPlaceMountainShare() {
  return placeMountainShare;
}

// Returns the exact height, not rounded, so the slope check below stays correct on gentle slopes.
function getMountainHeight(range, x) {
  const bigWave = Math.sin(x * 0.03 + range.offset) * range.bigWave;
  const smallWave = Math.sin(x * 0.11 + range.offset) * range.smallWave;
  return (range.height + bigWave + smallWave) * placeMountainShare;
}

// The mountain at x: { worldX, height, isFacingLight }, with the exact height. The light comes from the
// left, so a slope that goes up to the right, over step, faces it.
function getSlopeAt(range, x, getHeightShare, step = FINE_PIXEL) {
  const worldX = x + worldOffsetX;
  const height = getMountainHeight(range, worldX) * getHeightShare(x);
  const nextHeight = getMountainHeight(range, worldX + step) * getHeightShare(x + step);
  return { worldX, height, isFacingLight: nextHeight > height };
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

// Both rows of mountains of a scene, the far one first. farSnowColor and nearSnowColor are the snow on
// each row, or null for none. See drawMountains for the rest.
export function drawMountainRows(colors, farSnowColor, nearSnowColor, fromX, toX, getHeightShare) {
  const range = [fromX, toX, getHeightShare];
  drawMountains(FAR_MOUNTAINS, colors.farMountain, farSnowColor, colors, ...range);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, nearSnowColor, colors, ...range);
}

// Draws a row of mountains along the horizon, the far row in a paler color. snowColor is
// null for no snow. The light comes from the top left: a slope that goes up to the right is lit, one
// that goes down is in shade. The shape follows the world x, so it goes on across the whole world.
// fromX and toX limit the width. getHeightShare(x), from 0 to 1, lets a join sink the mountains into
// the sea. helpers: the season's colors with MOUNTAIN_HELPER_COLORS in them.
// A season with snow on the ground puts mountainForest in its colors. Then the whole mountain is
// white, dark forest covers the slopes under the tree line, and the bare tops have a few rock bands.
export function drawMountains(
  range,
  color,
  snowColor,
  helpers,
  fromX = 0,
  toX = WIDTH,
  getHeightShare = () => 1,
) {
  const hasSnowyGround = helpers.mountainForest !== undefined;
  let topSnowColor = snowColor;
  if (hasSnowyGround) {
    topSnowColor = mixColors(snowColor, color, range.snowHaze);
  }
  let snowShadeColor = null;
  if (topSnowColor !== null) {
    snowShadeColor = mixColors(topSnowColor, helpers.mountainSnowShade, 0.35);
  }
  let slopeLightColor = mixColors(color, helpers.mountainLight, 0.2);
  let slopeShadeColor = mixColors(color, helpers.mountainShade, 0.18);
  if (hasSnowyGround) {
    slopeLightColor = topSnowColor;
    slopeShadeColor = snowShadeColor;
  }

  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const { worldX, height: exactHeight, isFacingLight } = getSlopeAt(range, x, getHeightShare);
    const height = toFinePixel(exactHeight);
    const topY = HORIZON_Y - height;

    let slopeColor = slopeShadeColor;
    if (isFacingLight) {
      slopeColor = slopeLightColor;
    }
    // A mountain on snowy ground is white all over already, so it needs no snow cap.
    if (hasSnowyGround) {
      drawSnow(slopeColor, x, topY, height);
      continue;
    }
    ctx.fillStyle = slopeColor;
    ctx.fillRect(x, topY, FINE_PIXEL, height);

    const snowDepth = toFinePixel(height - getSnowLineHeight(range, worldX));
    if (topSnowColor !== null && snowDepth > 0) {
      let snowColor = snowShadeColor;
      if (isFacingLight) {
        snowColor = topSnowColor;
      }
      drawSnow(snowColor, x, topY, snowDepth);
    }
  }

  if (hasSnowyGround) {
    drawSlopeForest(
      range,
      color,
      topSnowColor,
      snowShadeColor,
      helpers,
      fromX,
      toX,
      getHeightShare,
    );
    drawRidgeRocks(range, helpers, snowShadeColor, fromX, toX, getHeightShare);
  } else {
    drawMountainStrokes(range, color, snowShadeColor, helpers, fromX, toX, getHeightShare);
  }
}

// The snow catches the moonlight, so the night tint darkens it less than the rest (see
// MOONLIT_TINT_SHARE in colors.js). In a cache it goes in its own layer for that. It is one column of
// snow, one fine pixel wide, from y down.
function drawSnow(color, x, y, height) {
  drawWithTintShare(MOONLIT_TINT_SHARE, () => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, FINE_PIXEL, height);
  });
}

// Returns a smooth random value from 0 to 1 along the column at x, as a function of y: a random
// value at each corner of a cell of cellWidth x cellHeight grid steps, with a soft curve between
// them. seed picks the pattern. It works out the value of each cell row once, so a column that
// asks for many y stays fast.
function makeColumnNoise(x, cellWidth, cellHeight, seed) {
  const cellX = Math.floor(x / cellWidth);
  const shareX = easeInOut(x / cellWidth - cellX);
  // By cell row. y is never below 0 here, so the rows fit in a list.
  const rowValues = [];

  function getRowValue(cellY) {
    if (rowValues[cellY] === undefined) {
      const left = pseudoRandom(cellX + seed, cellY);
      const right = pseudoRandom(cellX + 1 + seed, cellY);
      rowValues[cellY] = left + (right - left) * shareX;
    }
    return rowValues[cellY];
  }

  return (y) => {
    const cellY = Math.floor(y / cellHeight);
    const shareY = easeInOut(y / cellHeight - cellY);
    const top = getRowValue(cellY);
    return top + (getRowValue(cellY + 1) - top) * shareY;
  };
}

// The forest stands: the tree line goes up and down by up to STAND_SHIFT grid steps, in waves
// about STAND_WIDTH steps wide. The gullies of the snow line cut into it GULLY_CUT as deep, like
// paths of avalanches with no trees.
const STAND_WIDTH = 6;
const STAND_SHIFT = 3;
const GULLY_CUT = 0.5;
// The share of places with a tree: thin at the tree line, and up to DENSE_TREE_DENSITY from
// FOREST_FILL_DEPTH grid steps under it.
const TREE_LINE_DENSITY = 0.1;
const DENSE_TREE_DENSITY = 0.3;
const FOREST_FILL_DEPTH = 5;
// Under the thin trees at the tree line, the forest mass starts: from far away, the eye mixes the
// trees and the snow between them into one grey-green tone. FOREST_MASS_START is the depth share
// where it starts, and FOREST_MASS_SHARE how much of the tree color is in it.
const FOREST_MASS_START = 0.45;
const FOREST_MASS_SHARE = 0.6;
// The clearings and bogs: open snow in patches about CLEARING_WIDTH x CLEARING_HEIGHT steps big,
// on about CLEARING_SHARE of the slope, with a few lone trees.
const CLEARING_WIDTH = 9;
const CLEARING_HEIGHT = 3;
const CLEARING_SHARE = 0.2;
const CLEARING_TREE_DENSITY = 0.03;
// The forest stops 2 steps above the horizon, so it never reaches the water.
const FOREST_BOTTOM_Y = HORIZON_Y - 2;
// Seeds for pseudoRandom that no other call in this file uses.
const STAND_SEED = 1300;
const CLEARING_SEED = 1700;
const GROVE_SEED = 2100;
const TREE_SEED = 2500;

// Returns how high the forest reaches, in grid steps above the horizon.
function getTreeLineHeight(range, x) {
  const gullyCut = (range.snowLine - getSnowLineHeight(range, x)) * GULLY_CUT;
  const standShift = makeColumnNoise(x, STAND_WIDTH, 1, STAND_SEED)(range.offset) * 2 - 1;
  return range.treeLine - gullyCut + standShift * STAND_SHIFT;
}

// Dark spruce forest on the white slopes under the tree line, as seen from far away. Small groves
// of single trees at the ragged tree line, and lower down a calm forest mass with trees on it. Each
// tree is a short upright mark, 1 fine pixel wide and 2 tall. On a slope in shade all is darker.
// snowColor and snowShadeColor are the snow on the lit and the shaded slopes.
function drawSlopeForest(
  range,
  color,
  snowColor,
  snowShadeColor,
  helpers,
  fromX,
  toX,
  getHeightShare,
) {
  const treeColor = mixColors(helpers.mountainForest, color, range.forestHaze);
  const treeShadeColor = mixColors(treeColor, helpers.mountainShade, 0.3);
  const massColor = mixColors(snowColor, treeColor, FOREST_MASS_SHARE);
  const massShadeColor = mixColors(snowShadeColor, treeShadeColor, FOREST_MASS_SHARE);

  // Start on a whole step, so a join puts the trees where the season does.
  for (let x = Math.ceil(fromX); x < toX; x += FINE_PIXEL) {
    const { worldX, height, isFacingLight } = getSlopeAt(range, x, getHeightShare);
    const topY = HORIZON_Y - height;
    const treeLineY = HORIZON_Y - getTreeLineHeight(range, worldX);
    let columnTreeColor = treeShadeColor;
    let columnMassColor = massShadeColor;
    if (isFacingLight) {
      columnTreeColor = treeColor;
      columnMassColor = massColor;
    }

    // The forest mass is drawn first, in runs from massStartY down, and the trees on it after, so
    // each column sets each color once.
    const getClearing = makeColumnNoise(worldX, CLEARING_WIDTH, CLEARING_HEIGHT, CLEARING_SEED);
    const getGrove = makeColumnNoise(worldX, 2.5, 1.5, GROVE_SEED + range.offset * 10);
    ctx.fillStyle = columnMassColor;
    let massStartY = null;
    const treeYs = [];
    // Start 1 step below the top, so no tree pokes out over the edge.
    for (let y = toFinePixel(Math.max(topY + 1, treeLineY)); y < FOREST_BOTTOM_Y; y += FINE_PIXEL) {
      const depthShare = Math.min(1, (y - treeLineY) / FOREST_FILL_DEPTH);
      const clearing = getClearing(y);
      let density = CLEARING_TREE_DENSITY;
      let isForestMass = false;
      if (clearing >= CLEARING_SHARE) {
        density = TREE_LINE_DENSITY + (DENSE_TREE_DENSITY - TREE_LINE_DENSITY) * depthShare;
        // Near the tree line a smooth wave puts the trees in small groves, and makes the top
        // edge of the forest mass ragged. Lower down the forest is even.
        isForestMass = true;
        if (depthShare < 1) {
          const grove = getGrove(y);
          density *= 1 + (grove * 2 - 1) * (1 - depthShare);
          isForestMass = depthShare + (grove - 0.5) * 0.8 > FOREST_MASS_START;
        }
      }
      if (isForestMass && massStartY === null) {
        massStartY = y;
      }
      if (!isForestMass && massStartY !== null) {
        ctx.fillRect(x, massStartY, FINE_PIXEL, y - massStartY);
        massStartY = null;
      }
      // pseudoRandom keeps the trees in the same places in every frame.
      if (pseudoRandom(worldX * 3 + TREE_SEED + range.offset * 90, y * 5) < density) {
        treeYs.push(y);
      }
    }
    if (massStartY !== null) {
      ctx.fillRect(x, massStartY, FINE_PIXEL, FOREST_BOTTOM_Y - massStartY);
    }

    // Each tree goes up from its y, so it stays off the water.
    ctx.fillStyle = columnTreeColor;
    for (const treeY of treeYs) {
      ctx.fillRect(x, treeY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL * 2);
    }
  }
}

// How often a rock band starts, per grid step, on the lit and on the shaded side.
const ROCK_LIGHT_CHANCE = 0.05;
const ROCK_SHADE_CHANCE = 0.12;
// How far under the crest a band lies, in grid steps, and how long it is, in fine pixels.
const ROCK_MIN_DEPTH = 1.5;
const ROCK_DEPTH_RANGE = 4;
const ROCK_LENGTH = 5;
const ROCK_SEED = 2900;

// The rock on the bare tops: a few short bands that follow the ridge a little under the crest, as
// where the wind blows the snow off. More on the side in shade, where the face is steep.
function drawRidgeRocks(range, helpers, snowShadeColor, fromX, toX, getHeightShare) {
  const rockColor = mixColors(snowShadeColor, helpers.mountainShade, 0.25);
  ctx.fillStyle = rockColor;

  for (let x = Math.ceil(fromX); x < toX; x += 1) {
    const { worldX, isFacingLight } = getSlopeAt(range, x, getHeightShare, 1);
    let chance = ROCK_SHADE_CHANCE;
    if (isFacingLight) {
      chance = ROCK_LIGHT_CHANCE;
    }
    if (pseudoRandom(worldX + ROCK_SEED, range.offset) >= chance) {
      continue;
    }
    const depth =
      ROCK_MIN_DEPTH + pseudoRandom(worldX + ROCK_SEED, range.offset + 1) * ROCK_DEPTH_RANGE;

    for (let k = 0; k < ROCK_LENGTH; k++) {
      const pointX = x + k * FINE_PIXEL;
      const pointWorldX = pointX + worldOffsetX;
      const crestY = HORIZON_Y - getMountainHeight(range, pointWorldX) * getHeightShare(pointX);
      const y = toFinePixel(crestY + depth);
      // The band stays in the snow of the bare top, above the tree line.
      if (y >= HORIZON_Y - getTreeLineHeight(range, pointWorldX)) {
        break;
      }
      ctx.fillRect(pointX, y, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// Short strokes along the slopes, like marker strokes: lighter on the sunny side, darker in the shade.
// In the snow they are blue-grey, like rock showing through. snowStrokeColor is null for no snow.
function drawMountainStrokes(range, color, snowStrokeColor, helpers, fromX, toX, getHeightShare) {
  const lightStrokeColor = mixColors(color, helpers.mountainLight, 0.4);
  const shadeStrokeColor = mixColors(color, helpers.mountainShade, 0.35);

  for (let x = Math.ceil(fromX); x < toX; x += 1) {
    const { worldX, height, isFacingLight } = getSlopeAt(range, x, getHeightShare);
    const topY = HORIZON_Y - height;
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
      let strokeColor = shadeStrokeColor;
      if (isFacingLight) {
        stepY = -FINE_PIXEL;
        strokeColor = lightStrokeColor;
      }
      const isInSnow = snowStrokeColor !== null && y < snowBottomY;
      for (let k = 0; k < 3; k++) {
        const pointX = x + k * FINE_PIXEL;
        const pointY = y + k * stepY;
        if (isInSnow) {
          drawSnow(snowStrokeColor, pointX, pointY, FINE_PIXEL);
        } else {
          ctx.fillStyle = strokeColor;
          ctx.fillRect(pointX, pointY, FINE_PIXEL, FINE_PIXEL);
        }
      }
    }
  }
}
