// The small pines of the far forest in winter.

import { pseudoRandom } from "../../core/math.js";
import { FINE_PIXEL, ctx, toFinePixel } from "../drawing/canvas.js";
import { drawColorPicture } from "../drawing/shapes.js";

// The tier heights a small far pine can have, in grid steps.
const FAR_PINE_TIER_HEIGHTS = [2.5, 3, 3.5];
// A far pine is this much of its height wide on each side: from the narrowest to the widest.
const FAR_PINE_NARROWEST = 0.28;
export const FAR_PINE_WIDEST = 0.36;
// The share of the tiers that get snow on their left edge. Snow on every tier makes even white
// slashes across the forest.
const FAR_PINE_LEFT_SNOW_SHARE = 0.55;
// A smaller far pine has no snow clumps or ticks. On a small tree they only add noise.
const FAR_PINE_DETAIL_MIN_HEIGHT = 14;

// A small far pine, in the style of the big pines: a narrow cone of short tiers with a ragged edge.
// The light comes from the left. colors needs leavesShadow, leavesDark, leaves and leavesLight, and the
// optional snowLit and snowShaded. pseudoRandom gives each tree its own look, so neighbors are not copies.
export function drawPineTree(centerX, baseY, height, colors) {
  const seed = baseY + height;
  const tierHeight =
    FAR_PINE_TIER_HEIGHTS[Math.floor(pseudoRandom(centerX, seed) * FAR_PINE_TIER_HEIGHTS.length)];
  const tree = {
    centerX,
    topY: baseY - height,
    height,
    tierHeight,
    // The tiers start at a different row in each tree, so the tiers of two trees with the same
    // height and tier height do not line up side by side. It is a whole number of fine pixels.
    tierOffset: toFinePixel(pseudoRandom(seed, centerX + 3) * tierHeight),
    maxHalfWidth:
      height *
      (FAR_PINE_NARROWEST + pseudoRandom(seed, centerX) * (FAR_PINE_WIDEST - FAR_PINE_NARROWEST)),
  };

  for (let row = 0; row < height; row += FINE_PIXEL) {
    const tier = getFarPineTier(tree, row);
    const rowInTier = getFarPineRowInTier(tree, row);
    const halfWidth = getFarPineHalfWidth(tree, row);
    const left = centerX - halfWidth;
    const rowWidth = halfWidth * 2 + FINE_PIXEL;
    const y = tree.topY + row;

    ctx.fillStyle = colors.leavesShadow;
    ctx.fillRect(left, y, rowWidth, FINE_PIXEL);
    if (halfWidth >= FINE_PIXEL) {
      ctx.fillStyle = colors.leavesDark;
      ctx.fillRect(left + FINE_PIXEL, y, rowWidth - FINE_PIXEL * 2, FINE_PIXEL);
      // The lit green part. Its right end is not a straight line down the middle, or the whole
      // forest gets vertical stripes. It slants inside each tier, like the shade on a cone, and
      // pseudoRandom moves it a bit for each tier.
      const tierShift = (pseudoRandom(centerX, tier + seed) - 0.5) * 0.4;
      const litShare = 0.75 + tierShift + 0.3 * (1 - rowInTier / tree.tierHeight);
      ctx.fillStyle = colors.leaves;
      ctx.fillRect(
        left + FINE_PIXEL,
        y,
        Math.max(FINE_PIXEL, toFinePixel(halfWidth * litShare)),
        FINE_PIXEL,
      );
      if (rowInTier < 1) {
        ctx.fillStyle = colors.leavesLight;
        ctx.fillRect(left + FINE_PIXEL, y, toFinePixel(halfWidth * 0.6), FINE_PIXEL);
      }
    }

    if (colors.snowLit && pseudoRandom(tier + seed, centerX + 7) < FAR_PINE_LEFT_SNOW_SHARE) {
      // Each tier's snow has its own length: some tiers get a long line, some a short lump.
      // Then the snow lines of trees next to each other do not make a grid of slashes.
      const tierSnowShare = 0.25 + pseudoRandom(centerX + tier, seed) * 0.65;
      drawFarPineLeftSnow(tree, y, rowInTier, halfWidth, tierSnowShare, colors);
    }
  }

  if (colors.snowShaded) {
    const hasSnowDetails = height >= FAR_PINE_DETAIL_MIN_HEIGHT;
    for (let tier = 0; getFarPineTierTopRow(tree, tier + 1) <= height; tier++) {
      // pseudoRandom leaves a few tiers without the belt, so the trees do not look stamped.
      if (pseudoRandom(tier, centerX + seed) < 0.8) {
        drawFarPineSnowBelt(tree, tier, colors);
      }
      // More than half the tiers also get a small clump of snow inside the tree,
      // in one of the Tetris-like shapes.
      if (hasSnowDetails && pseudoRandom(centerX + seed, tier) < 0.6) {
        const place = pseudoRandom(tier + seed, centerX) * 2 - 1;
        const shape =
          FAR_PINE_SNOW_SHAPES[
            Math.floor(pseudoRandom(seed - tier, centerX) * FAR_PINE_SNOW_SHAPES.length)
          ];
        drawFarPineSnowSprinkle(tree, tier, place, shape, colors);
      }
      // Most tiers get a small "`" on the right side.
      if (hasSnowDetails && pseudoRandom(tier + centerX, seed) < 0.8) {
        drawFarPineSnowTick(tree, tier, colors);
      }
    }
  }
}

// The tier of a small far pine that a row is in. Rows are counted from the top of the tree.
// The top tier is 0. It is shorter than the others when the tree has a tier offset.
function getFarPineTier(tree, row) {
  return Math.floor((row + tree.tierOffset) / tree.tierHeight);
}

// Where a row is inside its tier: 0 at the top of the tier.
function getFarPineRowInTier(tree, row) {
  return (row + tree.tierOffset) % tree.tierHeight;
}

// The first row of a tier. It is less than 0 for the top tier when it is cut short.
function getFarPineTierTopRow(tree, tier) {
  return tier * tree.tierHeight - tree.tierOffset;
}

// The half width of a small far pine at a row, counted from its top, in grid steps.
// Each tier starts narrow and gets wider toward its bottom.
function getFarPineHalfWidth(tree, row) {
  const rowInTier = getFarPineRowInTier(tree, row);
  const tierShare = 0.55 + (0.45 * rowInTier) / tree.tierHeight;
  // The + 1 widens the tip a little, so it is not a long, thin stick.
  return toFinePixel(tree.maxHalfWidth * ((row + 1) / tree.height) * tierShare);
}

// The snow on the lit left side of one row of a small far pine. It lies along the lower, outer part
// of the tier's edge, and is thickest at its first row. It stays just inside the dark outline, so the
// outline stays whole in front of the snowy mountains. The tip is too thin, so it has no snow.
// snowShare is how much of the tier's left edge has snow, from its bottom up.
function drawFarPineLeftSnow(tree, y, rowInTier, halfWidth, snowShare, colors) {
  if (halfWidth < FINE_PIXEL * 2) {
    return;
  }
  const snowStart = toFinePixel(tree.tierHeight * (1 - snowShare));
  if (rowInTier < snowStart) {
    return;
  }
  // The first row of snow is 2 fine pixels wide, like a lump on the branch.
  let snowWidth = FINE_PIXEL;
  if (rowInTier === snowStart) {
    snowWidth = FINE_PIXEL * 2;
  }
  ctx.fillStyle = colors.snowLit;
  ctx.fillRect(tree.centerX - halfWidth + FINE_PIXEL, y, snowWidth, FINE_PIXEL);
}

// A tiny belt of light blue snow on the shaded right side of one tier, shaped like "-'": a short dash
// near the bottom of the tier that tips up at the right edge. It makes the tree look round. It stays
// inside the dark outline.
function drawFarPineSnowBelt(tree, tier, colors) {
  const dashRow = getFarPineTierTopRow(tree, tier + 1) - FINE_PIXEL * 2;
  const dashHalfWidth = getFarPineHalfWidth(tree, dashRow);
  if (dashHalfWidth < 1.5) {
    return;
  }
  const tipRow = dashRow - FINE_PIXEL;
  const tipX = tree.centerX + getFarPineHalfWidth(tree, tipRow) - FINE_PIXEL;
  // The dash ends just left of the tip, and reaches a third of the way to the middle.
  const dashEndX = Math.min(tipX - FINE_PIXEL, tree.centerX + dashHalfWidth - FINE_PIXEL * 2);
  const dashLength = Math.max(FINE_PIXEL, toFinePixel(dashHalfWidth / 3));

  ctx.fillStyle = colors.snowShaded;
  ctx.fillRect(dashEndX - dashLength + FINE_PIXEL, tree.topY + dashRow, dashLength, FINE_PIXEL);
  ctx.fillRect(tipX, tree.topY + tipRow, FINE_PIXEL, FINE_PIXEL);
}

// The shapes of the small snow clumps inside the far pines, one fine pixel for each "#".
// They look like tiny Tetris pieces. Each has a flat bottom, so it sits on a branch like snow.
const FAR_PINE_SNOW_SHAPES = [
  ["..#", "##."], // the "-'" of the belt
  ["#..", "###"], // L
  ["..#", "###"], // J
  [".#.", "###"], // upside-down T
  [".##", "##."], // S
  ["##.", ".##"], // Z
  ["##"], // a short bar
];

// A small clump of snow inside one tier, in one of the FAR_PINE_SNOW_SHAPES. place is where it
// sits, from -1 (left) to 1 (right), and it stays in the middle part of the tier, away from the
// edges. On the lit left half it is white, on the shaded right half light blue.
function drawFarPineSnowSprinkle(tree, tier, place, shape, colors) {
  const bottomRow = getFarPineTierTopRow(tree, tier + 1) - FINE_PIXEL * 3;
  const halfWidth = getFarPineHalfWidth(tree, bottomRow);
  if (halfWidth < 2) {
    return;
  }
  const shapeWidth = shape[0].length * FINE_PIXEL;
  const x = toFinePixel(tree.centerX + place * halfWidth * 0.5 - shapeWidth / 2);
  const topY = tree.topY + bottomRow - (shape.length - 1) * FINE_PIXEL;
  let color = colors.snowShaded;
  if (x + shapeWidth / 2 < tree.centerX) {
    color = colors.snowLit;
  }
  drawColorPicture(shape, { "#": color }, x, topY, FINE_PIXEL);
}

// A small "`" of light blue snow on the shaded right side of one tier: 2 fine pixels that slant
// down to the right. It sits in the upper part of the tier, so it does not touch the belt below.
function drawFarPineSnowTick(tree, tier, colors) {
  const row = getFarPineTierTopRow(tree, tier) + toFinePixel(tree.tierHeight * 0.4);
  const halfWidth = getFarPineHalfWidth(tree, row);
  if (halfWidth < 1.5) {
    return;
  }
  const x = toFinePixel(tree.centerX + halfWidth * 0.5);
  ctx.fillStyle = colors.snowShaded;
  ctx.fillRect(x, tree.topY + row, FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(x + FINE_PIXEL, tree.topY + row + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
}
