// Pine trees: the small far pines, and the big pines that sway in the wind.

import { pseudoRandom } from "../../core/math.js";
import {
  FINE_PIXEL,
  PIXELS_PER_STEP,
  ctx,
  getCachedCanvas,
  toFinePixel,
} from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { getWindStrength } from "../weather/wind.js";

// The space between two tiers of pine branches, in grid steps: from the smallest, plus up to the
// extra. It is about what the needles hang down, so the top of each tier shows, with its snow.
// pseudoRandom picks the space for each tier, so the tree does not look like stacked plates.
const PINE_TIER_SPACING = { smallest: 2, extra: 1.5 };

// Big pines in the style of a pixel-art pine from a picture: a trunk with tiers of sprays that
// slope down. pine is { x, baseY, height }.
// colors needs leavesShadow, leavesDark, leaves, leavesLight, trunk, trunkLight and trunkDark.
// colors.snowLit, colors.snowShaded and colors.snowShadow are optional: they put lumps of snow
// on the sprays.

function getPineTrunkHeight(pine) {
  return Math.max(3, Math.floor(pine.height / 7));
}

export function getPineMaxBranchLength(pine) {
  return pine.height * 0.39;
}

// The dark core behind the branches is a cone this wide, as a share of the longest branch.
const PINE_CORE_SHARE = 0.5;

// The y of the lowest tier of branches. The sprays droop below their tier, so the lowest tier starts
// higher than the top of the trunk. The dark core ends here too, so the branches hide its bottom.
function getPineCrownBottomY(pine) {
  return toFinePixel(pine.baseY - getPineTrunkHeight(pine) - getPineMaxBranchLength(pine) * 0.25);
}

// Plans the tiers of a pine, from the lowest to the highest. Each tier has its height, its branch
// length, and the area it fills, so it can be cached on its own small canvas.
export function getPineTiers(pine) {
  const crownBottomY = getPineCrownBottomY(pine);
  const crownHeight = crownBottomY - (pine.baseY - pine.height);
  const tiers = [];
  let y = crownBottomY;
  while (y > pine.baseY - pine.height + 1) {
    const index = tiers.length;
    const heightShare = (crownBottomY - y) / crownHeight;
    // pseudoRandom makes each tier a bit longer or shorter, so the outline is ragged,
    // but it stays close to a cone.
    const randomShare = 0.8 + pseudoRandom(pine.x, y) * 0.35;
    // The lowest tiers are a bit shorter, so their drooping tips do not hang below the crown.
    let bottomShare = 1;
    if (heightShare < 0.15) {
      bottomShare = 0.75 + (heightShare / 0.15) * 0.25;
    }
    const branchLength =
      (getPineMaxBranchLength(pine) * (1 - heightShare) + 2) * randomShare * bottomShare;
    // Room for the tips, the snow on top, and the strokes that droop down over the tiers below.
    const area = {
      x: toFinePixel(pine.x - branchLength - 3),
      y: toFinePixel(y - 3),
      width: Math.ceil(branchLength * 2 + 6),
      height: Math.ceil(branchLength * 0.75 + 10),
    };
    tiers.push({ index, y, heightShare, branchLength, area });
    y -= toFinePixel(
      PINE_TIER_SPACING.smallest + pseudoRandom(pine.x, index + 50) * PINE_TIER_SPACING.extra,
    );
  }
  return tiers;
}

// The trunk with bark lines, a dark core behind the branches, so no sky shows through
// the middle of the tree, and a thin spire on top.
function drawPineTrunk(pine, colors) {
  const topY = pine.baseY - pine.height;
  const crownBottomY = getPineCrownBottomY(pine);
  const coreHeight = crownBottomY - topY;
  const coreHalfWidth = getPineMaxBranchLength(pine) * PINE_CORE_SHARE;

  // The wood goes up into the crown, under the lowest branches. A lower top leaves a gap under
  // the lowest tier, where the ground snow shows and looks like snow on the trunk.
  drawPineTrunkWood(pine, crownBottomY, colors);

  ctx.fillStyle = colors.leavesShadow;
  for (let row = 0; row < coreHeight; row += FINE_PIXEL) {
    const halfWidth = toFinePixel(coreHalfWidth * (row / coreHeight));
    ctx.fillRect(pine.x - halfWidth, topY + row, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  }

  // The spire: a thin green line on top, with a light edge on the left.
  ctx.fillStyle = colors.leaves;
  ctx.fillRect(pine.x, topY - 1, FINE_PIXEL, 5);
  ctx.fillStyle = colors.leavesLight;
  ctx.fillRect(pine.x - FINE_PIXEL, topY + 1, FINE_PIXEL, 2);
}

// The wood of the trunk, from topY down to the ground. It is a bit wider at the foot.
// The light comes from the left, so the left edge is light and the right side is in shade.
// Long bark lines run down it. Each line waves by one fine pixel and has a few short breaks.
// A slow sine wave sets the waves and breaks, so the lines stay long and smooth, not blocky.
function drawPineTrunkWood(pine, topY, colors) {
  const trunkWidth = toFinePixel(Math.max(3, pine.height * 0.08));
  for (let y = topY; y < pine.baseY; y += FINE_PIXEL) {
    let flare = 0;
    if (pine.baseY - y <= 1) {
      flare = FINE_PIXEL;
    }
    const left = toFinePixel(pine.x - trunkWidth / 2) - flare;
    const width = trunkWidth + flare * 2;

    ctx.fillStyle = colors.trunk;
    ctx.fillRect(left, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.trunkLight;
    ctx.fillRect(left, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.trunkDark;
    ctx.fillRect(left + width - FINE_PIXEL * 2, y, FINE_PIXEL * 2, FINE_PIXEL);

    let line = 0;
    for (let lineX = left + 1.5; lineX < left + width - 1.5; lineX += 1.5) {
      const isBreak = Math.sin(y * 0.35 + line * 4) > 0.85;
      if (!isBreak) {
        let wave = 0;
        if (Math.sin(y * 0.5 + line * 2) > 0.3) {
          wave = FINE_PIXEL;
        }
        ctx.fillRect(lineX + wave, y, FINE_PIXEL, FINE_PIXEL);
      }
      line++;
    }
  }
}

// One tier: a spray of needles to each side. pseudoRandom moves the right spray
// a bit lower than the left one, so the two sides do not meet in a V in the middle.
function drawPineTier(pine, tier, colors) {
  const rightY = tier.y + toFinePixel(pseudoRandom(tier.y, pine.x) * 2.5);
  drawPineSpray(pine.x, tier.y, -1, tier, colors);
  drawPineSpray(pine.x, rightY, 1, tier, colors);
}

// How far the branch tips of a tier move down in the wind, in grid steps. Less than 0 moves them up.
// A gust moves across the scene from left to right, so the trees on the left move a moment earlier,
// and the whole tree bends together. Higher tiers are lighter, so they move a bit more.
export function getPineTierBend(pine, tier, time) {
  const gustTime = time - pine.x * 0.02;
  const sway = Math.sin(gustTime * 0.8);
  // Two slow waves at different speeds never line up the same way twice,
  // so the gusts get stronger and weaker in a way that feels random.
  const gust = 0.5 + 0.3 * Math.sin(gustTime * 0.31) + 0.2 * Math.sin(gustTime * 0.83 + 1.3);
  // Each tier also flutters a little, at its own speed and its own moment.
  const flutterSpeed = 1.5 + pseudoRandom(pine.x, tier.index) * 1.5;
  const flutter = 0.3 * Math.sin(time * flutterSpeed + pseudoRandom(tier.index, pine.x) * 6.3);
  // A stronger wind bends the branches further (see weather/wind.js).
  return (sway * gust + flutter) * (0.6 + 0.6 * tier.heightShare) * getWindStrength();
}

// How far the branch moves down at x, in grid steps. Near the trunk it stays still, and the
// further out, the more it moves, the way the palm leaves bend. It rounds to the nearest
// fine pixel, so the branch stays sharp.
export function getBranchBendOffset(pine, tier, bend, x) {
  const share = Math.min(1, Math.abs(x - pine.x) / tier.branchLength);
  return Math.round(bend * share * share * PIXELS_PER_STEP) / PIXELS_PER_STEP;
}

// Copies a cached tier so its branches bend. The tier is copied in column strips, and each strip
// moves down by the bend at its distance from the trunk. Columns next to each other that move
// by the same amount are copied together, so a tier needs only a few copies.
// The tier is in a slot of partsCanvas, with its top at slotY (see getPinePartSlots).
function drawBendingTier(partsCanvas, slots, slotY, pine, tier, bend) {
  const area = tier.area;
  const areaRight = area.x + area.width;
  let stripStartX = area.x;
  while (stripStartX < areaRight) {
    const stripOffset = getBranchBendOffset(pine, tier, bend, stripStartX);
    let stripEndX = stripStartX + FINE_PIXEL;
    while (
      stripEndX < areaRight &&
      getBranchBendOffset(pine, tier, bend, stripEndX) === stripOffset
    ) {
      stripEndX += FINE_PIXEL;
    }
    const stripWidth = stripEndX - stripStartX;
    ctx.drawImage(
      partsCanvas,
      (stripStartX - slots.area.x) * PIXELS_PER_STEP,
      slotY * PIXELS_PER_STEP,
      stripWidth * PIXELS_PER_STEP,
      area.height * PIXELS_PER_STEP,
      stripStartX,
      area.y + stripOffset,
      stripWidth,
      area.height,
    );
    stripStartX = stripEndX;
  }
}

// The trunk and the tiers of a pine are cached on one hidden canvas, each part in its own slot, one
// under the other, so at dusk the cache makes one tinted copy for the whole pine (see getCachedCanvas
// in canvas.js). parts are the areas of the parts. Returns the area of the canvas, with the scene's x,
// and the top y of each part's slot.
function getPinePartSlots(parts) {
  const left = Math.min(...parts.map((part) => part.x));
  const right = Math.max(...parts.map((part) => part.x + part.width));
  const slotYs = [];
  let slotY = 0;
  for (const part of parts) {
    slotYs.push(slotY);
    slotY += part.height;
  }
  return { area: { x: left, y: 0, width: right - left, height: slotY }, slotYs };
}

// Draws each part of a pine in its slot. A part is clipped to its slot, so it does not reach into
// the next one.
function drawPinePartsInSlots(parts, slots, drawPart) {
  parts.forEach((part, i) => {
    ctx.save();
    ctx.translate(0, slots.slotYs[i] - part.y);
    ctx.beginPath();
    ctx.rect(part.x, part.y, part.width, part.height);
    ctx.clip();
    drawPart(i);
    ctx.restore();
  });
}

// Draws a pine whose branches move in the wind. The trunk and each tier are drawn once on a hidden
// canvas. In every frame they are only copied, with the branches of each tier bent.
// The lowest tier is drawn first, so the higher branches hang over the lower ones.
// name must be different for each pine.
export function drawSwayingPine(name, pine, colors, time) {
  const maxBranchLength = getPineMaxBranchLength(pine);
  if (colors.footShadow !== undefined) {
    drawPineFootShadow(pine, maxBranchLength, colors.footShadow);
  }
  const trunkArea = {
    x: toFinePixel(pine.x - maxBranchLength * PINE_CORE_SHARE - 1),
    y: toFinePixel(pine.baseY - pine.height - 2),
    width: Math.ceil(maxBranchLength * PINE_CORE_SHARE * 2 + 2),
    height: Math.ceil(pine.height + 3),
  };
  const tiers = getPineTiers(pine);
  // The trunk is the first part, then the tiers.
  const parts = [trunkArea, ...tiers.map((tier) => tier.area)];
  const slots = getPinePartSlots(parts);
  const drawParts = (pineColors) =>
    drawPinePartsInSlots(parts, slots, (i) => {
      if (i === 0) {
        drawPineTrunk(pine, pineColors);
      } else {
        drawPineTier(pine, tiers[i - 1], pineColors);
      }
    });
  const partsCanvas = getCachedCanvas(name + "-parts", colors, drawParts, slots.area);

  ctx.drawImage(
    partsCanvas,
    (trunkArea.x - slots.area.x) * PIXELS_PER_STEP,
    0,
    trunkArea.width * PIXELS_PER_STEP,
    trunkArea.height * PIXELS_PER_STEP,
    trunkArea.x,
    trunkArea.y,
    trunkArea.width,
    trunkArea.height,
  );
  tiers.forEach((tier, i) => {
    const bend = getPineTierBend(pine, tier, time);
    drawBendingTier(partsCanvas, slots, slots.slotYs[i + 1], pine, tier, bend);
  });
}

// A flat blue shadow on the snow at the foot of a pine, under its lowest branches: 2 rows of fine
// pixels, the lower one shorter, so it looks like a flat oval.
function drawPineFootShadow(pine, maxBranchLength, color) {
  const halfWidth = toFinePixel(maxBranchLength * 0.7);
  const lowerHalfWidth = toFinePixel(maxBranchLength * 0.45);
  ctx.fillStyle = color;
  ctx.fillRect(pine.x - halfWidth, pine.baseY - FINE_PIXEL, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(pine.x - lowerHalfWidth, pine.baseY, lowerHalfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
}

// The part of a branch that gets snow, as shares of its length: its outer end, which the tier above
// does not cover.
const SNOW_CAP_START = 0.62;
const SNOW_CAP_END = 0.97;
// The share of the branches that stay bare, on the lit left and on the shaded right. The right side
// gets less snow, and some bare branches keep the snow from making even white stripes.
const BARE_BRANCH_SHARE = { left: 0.15, right: 0.45 };

// Returns the y of the top of a stroke at place, a share of its length from 0 to 1.
// The stroke goes down and flattens near the tip, so the tip points out to the side.
function getPineStrokeTop(startY, slope, length, place) {
  return toFinePixel(startY + slope * length * (place - 0.3 * place * place * place));
}

// One spray of needles: a long main stroke that goes down and out from the trunk, and 2 shorter
// fingers that hang from its underside. The strokes droop over the tiers below, so the tree looks
// like overlapping sprays, not rows. The fingers are drawn first, so the main stroke lies on top.
// Low tiers droop less, so the bottom of the crown stays level above the trunk.
// pseudoRandom picks the same strokes in every frame. direction is -1 for left and 1 for right.
function drawPineSpray(trunkX, trunkY, direction, tier, colors) {
  const length = tier.branchLength;
  const seed = trunkX + direction * trunkY;
  const slope = 0.35 + 0.35 * tier.heightShare + pseudoRandom(seed, 1) * 0.2;
  const thickness = Math.min(3.5, 1.5 + length * 0.12);
  // The main stroke starts a little past the middle, so no line shows where the two sides meet.
  const startX = trunkX - direction * FINE_PIXEL * 2;

  for (let finger = 2; finger >= 1; finger--) {
    const along = length * (0.2 + 0.25 * finger + pseudoRandom(seed, finger + 2) * 0.1);
    const fingerX = startX + direction * along;
    const fingerY = trunkY + along * slope * 0.8 + thickness * 0.5;
    const fingerLength = (length - along) * (0.9 + pseudoRandom(seed, finger + 4) * 0.3) + 1;
    const fingerLight = getPineStrokeLight(seed, finger, direction, 0.6);
    drawPineStroke(
      fingerX,
      fingerY,
      direction,
      fingerLength,
      slope + 0.1,
      thickness * 0.75,
      fingerLight,
      colors,
    );
  }
  const light = getPineStrokeLight(seed, 0, direction, 1);
  drawPineStroke(
    startX,
    trunkY,
    direction,
    length + FINE_PIXEL * 2,
    slope,
    thickness,
    light,
    colors,
  );
  if (colors.snowLit) {
    drawPineStrokeSnow(startX, trunkY, direction, length + FINE_PIXEL * 2, slope, colors);
  }
}

// Picks the part of a stroke that gets a light top: { start, end }, as shares of its length,
// or null when the stroke has no light. The light comes from the left, so on the left most strokes
// get light, on the right fewer. The light is on the outer part of the stroke, toward the tip.
// The part near the trunk stays dark, so the middle of the tree is in shadow. chance is a share of the usual chance.
function getPineStrokeLight(seed, stroke, direction, chance) {
  let litChance = 0.95 * chance;
  if (direction > 0) {
    litChance = 0.75 * chance;
  }
  if (pseudoRandom(seed, stroke + 10) >= litChance) {
    return null;
  }
  const start = 0.45 + pseudoRandom(seed, stroke + 20) * 0.15;
  return { start, end: 0.85 + pseudoRandom(seed, stroke + 30) * 0.1 };
}

// One stroke of needles: a band that is thick near its start and thins out to a point.
// Its top is green, with a light patch if light is not null, then dark, with a shadow line below.
function drawPineStroke(startX, startY, direction, length, slope, thickness, light, colors) {
  for (let step = 0; step <= length; step += FINE_PIXEL) {
    const place = step / length;
    // Full thickness soon after the start, then thinner toward the tip.
    let growth = 1 - ((place - 0.15) / 0.85) * 0.85;
    if (place < 0.15) {
      growth = 0.5 + (place / 0.15) * 0.5;
    }
    const height = toFinePixel(Math.max(FINE_PIXEL, thickness * growth));
    const x = toFinePixel(startX + direction * step);
    const top = getPineStrokeTop(startY, slope, length, place);

    ctx.fillStyle = colors.leavesShadow;
    ctx.fillRect(x, top, FINE_PIXEL, height + FINE_PIXEL);
    // The tip catches the light like the tips of the pine in the picture: the middle green, with
    // a dark underside, so the points of the outline still stand out.
    if (place > 0.8) {
      ctx.fillStyle = colors.leaves;
      ctx.fillRect(x, top, FINE_PIXEL, height);
      continue;
    }
    ctx.fillStyle = colors.leavesDark;
    ctx.fillRect(x, top, FINE_PIXEL, height);
    // Some columns stay dark, so the stroke looks like separate needles, not a smooth band.
    // pseudoRandom picks the same columns in every frame.
    if (pseudoRandom(x, top) < 0.15) {
      continue;
    }
    ctx.fillStyle = colors.leaves;
    ctx.fillRect(x, top, FINE_PIXEL, toFinePixel(Math.max(FINE_PIXEL, height * 0.8)));
    if (light !== null && place >= light.start && place <= light.end) {
      ctx.fillStyle = colors.leavesLight;
      ctx.fillRect(x, top, FINE_PIXEL, toFinePixel(Math.max(FINE_PIXEL, height * 0.75)));
    }
  }
}

// Snow lies in one cap along the top of the outer end of a branch, where the tier above does not cover
// it, thickest in its middle. It is white on the lit left and light blue on the right, where more
// branches stay bare. A shadow line under the cap keeps it apart from the green.
function drawPineStrokeSnow(startX, startY, direction, length, slope, colors) {
  let snowColor = colors.snowLit;
  let bareShare = BARE_BRANCH_SHARE.left;
  if (direction > 0) {
    snowColor = colors.snowShaded;
    bareShare = BARE_BRANCH_SHARE.right;
  }
  if (pseudoRandom(startX, startY + direction) < bareShare) {
    return;
  }
  const shadowColor = mixColors(colors.snowShadow, colors.leavesDark, 0.5);
  const capLength = length * (SNOW_CAP_END - SNOW_CAP_START);
  for (let step = length * SNOW_CAP_START; step <= length * SNOW_CAP_END; step += FINE_PIXEL) {
    const placeInCap = (step - length * SNOW_CAP_START) / capLength;
    const capHeight = toFinePixel(1 + 0.6 * Math.sin(Math.PI * placeInCap));
    const x = toFinePixel(startX + direction * step);
    const top = getPineStrokeTop(startY, slope, length, step / length);
    ctx.fillStyle = snowColor;
    ctx.fillRect(x, top + FINE_PIXEL - capHeight, FINE_PIXEL, capHeight);
    ctx.fillStyle = shadowColor;
    ctx.fillRect(x, top + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
}
