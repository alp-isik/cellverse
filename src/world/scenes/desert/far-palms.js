// The small palms far away in the desert, in groves.

import { pseudoRandom, toRadians } from "../../../core/math.js";
import { FINE_PIXEL, HORIZON_Y, ctx, toFinePixel, worldOffsetX } from "../../drawing/canvas.js";
import { metersToSteps } from "../../drawing/sizes.js";
import { getShownWaterKind, hasWaterToTheHorizon } from "../../land/water.js";

// The palms along the far bank of a river, and at the far shore of a lake or the sea, stand in groves
// every GROVE_SPACING steps. Each grove of a river bank has a few palms of real size, and each grove
// at the horizon a few small palms, like the far forest of the other scenes.
const GROVE_SPACING = 46;
export const RIVER_BANK_Y = 125.5;

// A small palm, like those far away: a thin trunk and a crown of fronds that hang more the lower they
// start. colors.farPalm is dark, mid and light. height is in grid steps.
function drawSmallPalm(colors, x, groundY, height, lean) {
  const trunkHeight = toFinePixel(height * 0.72);
  const topX = toFinePixel(x + lean);
  // A bigger palm, nearer to us, has a trunk of 2 fine pixels in the trunk colors, lit on the left.
  const isBig = height > 14;
  for (let rise = 0; rise < trunkHeight; rise += FINE_PIXEL) {
    const trunkX = toFinePixel(x + (lean * rise) / trunkHeight);
    const y = groundY - rise - FINE_PIXEL;
    if (isBig) {
      ctx.fillStyle = colors.palmTrunkLight;
      ctx.fillRect(trunkX - FINE_PIXEL, y, FINE_PIXEL, FINE_PIXEL);
      ctx.fillStyle = colors.palmTrunk;
    } else {
      ctx.fillStyle = colors.farPalm[0];
    }
    ctx.fillRect(trunkX, y, FINE_PIXEL, FINE_PIXEL);
  }
  const topY = groundY - trunkHeight;
  const frondLength = height * 0.32;
  const angles = [-160, -128, -100, -75, -48, -18, 165, 15];
  angles.forEach((angle, i) => {
    const radians = toRadians(angle);
    const droop = frondLength * (0.35 + Math.abs(Math.cos(radians)) * 0.35);
    ctx.fillStyle = colors.farPalm[i % 2 === 0 ? 1 : 0];
    for (let along = FINE_PIXEL; along <= frondLength; along += FINE_PIXEL) {
      const share = along / frondLength;
      const frondX = toFinePixel(topX + Math.cos(radians) * along);
      const frondY = toFinePixel(topY + Math.sin(radians) * along + droop * share * share);
      ctx.fillRect(frondX, frondY, FINE_PIXEL, FINE_PIXEL);
      // The leaflets hang under the rib of a bigger palm, longest in the middle of the frond.
      if (isBig && share > 0.15 && share < 0.95) {
        const leaflet = toFinePixel(Math.sin(share * Math.PI) * 1.5) + FINE_PIXEL;
        ctx.fillRect(frondX, frondY + FINE_PIXEL, FINE_PIXEL, leaflet);
      }
    }
  });
  ctx.fillStyle = colors.farPalm[2];
  ctx.fillRect(topX - FINE_PIXEL, topY - FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
}

// The palms of the groves from fromX to toX, standing at groundY: in each cell of GROVE_SPACING steps
// one grove of 2 to 4 palms, or none. getHeight(i) gives the height of the palm. They follow the
// world x, so they go on into a join. seed keeps the groves of the river and of the horizon apart.
function drawGroves(colors, fromX, toX, groundY, getHeight, seed) {
  const firstCell = Math.floor((fromX + worldOffsetX) / GROVE_SPACING) - 1;
  const lastCell = Math.floor((toX + worldOffsetX) / GROVE_SPACING) + 1;
  for (let cell = firstCell; cell <= lastCell; cell++) {
    if (pseudoRandom(cell, seed) < 0.35) {
      continue;
    }
    const count = 2 + Math.floor(pseudoRandom(cell, seed + 1) * 3);
    for (let i = 0; i < count; i++) {
      const worldX = cell * GROVE_SPACING + 6 + i * 5 + pseudoRandom(cell * 7 + i, seed + 2) * 4;
      const x = toFinePixel(worldX - worldOffsetX);
      if (x < fromX - 10 || x > toX + 10) {
        continue;
      }
      const lean = (pseudoRandom(cell * 7 + i, seed + 3) - 0.5) * 3;
      drawSmallPalm(colors, x, groundY, getHeight(cell * 7 + i), lean);
    }
  }
}

// The small palms at the sandy far shore of a lake or the sea, not to scale, like the far forest of
// the other scenes.
export function drawFarShorePalms(colors, fromX, toX) {
  if (!hasWaterToTheHorizon()) {
    return;
  }
  drawGroves(colors, fromX, toX, HORIZON_Y - 1, (i) => 5 + pseudoRandom(i, 705) * 3, 706);
}

// The palms on the far bank of a river, about 8 to 12 m tall (see sizes.js), over a green strip of
// fields and reeds along the water.
export function drawRiverBankPalms(colors, fromX, toX) {
  if (getShownWaterKind() !== "river") {
    return;
  }
  ctx.fillStyle = colors.riverBank;
  ctx.fillRect(fromX, RIVER_BANK_Y - FINE_PIXEL, toX - fromX, 1);
  drawGroves(
    colors,
    fromX,
    toX,
    RIVER_BANK_Y,
    (i) => metersToSteps(8 + pseudoRandom(i, 707) * 4, RIVER_BANK_Y),
    708,
  );
}
