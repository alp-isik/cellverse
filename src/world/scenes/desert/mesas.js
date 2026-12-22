// The red rock mesas far away in the desert.

import { pseudoRandom } from "../../../core/math.js";
import { FINE_PIXEL, HORIZON_Y, ctx, toFinePixel, worldOffsetX } from "../../drawing/canvas.js";
import { getPlaceMountainShare } from "../../land/mountains.js";

// The mesas: flat tops of hard rock with steep cliffs, and slopes of fallen stones below them. Each
// cell of MESA_CELL steps of the world x has one, or none. The cliffs show bands of rock. The left side
// of a mesa faces the light. getHeightShare(x) lets a join sink them into the sea.
const MESA_CELL = 72;
const MESA_SEED = 704;

// The mesa of a cell: its middle, the half width of its flat top, its height, and how wide its slope
// is. null when the cell has none.
function getMesa(cell) {
  if (pseudoRandom(cell, MESA_SEED) < 0.25) {
    return null;
  }
  const height = (7 + pseudoRandom(cell, MESA_SEED + 1) * 10) * getPlaceMountainShare();
  return {
    middleX: cell * MESA_CELL + 16 + pseudoRandom(cell, MESA_SEED + 2) * 40,
    topHalfWidth: 4 + pseudoRandom(cell, MESA_SEED + 3) * 14,
    height,
    slopeWidth: 4 + height * 0.8,
  };
}

// How high a mesa stands at a world x: its flat top, a cliff of a third of its height at the edge of
// the top, and its slope down to the plain.
function getMesaHeightAt(mesa, worldX) {
  const distance = Math.abs(worldX - mesa.middleX) - mesa.topHalfWidth;
  if (distance <= 0) {
    return mesa.height;
  }
  const slopeShare = 1 - distance / mesa.slopeWidth;
  if (slopeShare <= 0) {
    return 0;
  }
  return mesa.height * 0.68 * Math.pow(slopeShare, 1.4);
}

export function drawMesas(colors, fromX, toX, getHeightShare = () => 1) {
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const cell = Math.floor(worldX / MESA_CELL);
    // The highest mesa at this x, of this cell and the 2 next to it.
    let highest = null;
    let height = 0;
    for (let near = cell - 1; near <= cell + 1; near++) {
      const mesa = getMesa(near);
      if (mesa === null) {
        continue;
      }
      const mesaHeight = getMesaHeightAt(mesa, worldX);
      if (mesaHeight > height) {
        height = mesaHeight;
        highest = mesa;
      }
    }
    height = toFinePixel(height * getHeightShare(x));
    if (highest === null || height <= 0) {
      continue;
    }
    const topY = HORIZON_Y - height;
    const isTop = Math.abs(worldX - highest.middleX) <= highest.topHalfWidth;
    let sideColor = colors.mesaShade;
    if (worldX < highest.middleX) {
      sideColor = colors.mesaLight;
    }
    ctx.fillStyle = isTop ? colors.mountain : sideColor;
    ctx.fillRect(x, topY, FINE_PIXEL, height);
    if (isTop) {
      // The cliff under the flat top shows its bands of rock, a fine pixel each step down.
      const cliffHeight = toFinePixel(highest.height * 0.32 * getHeightShare(x));
      ctx.fillStyle = colors.mesaBand;
      for (let band = 1; band < cliffHeight; band += 1) {
        ctx.fillRect(x, topY + band, FINE_PIXEL, FINE_PIXEL);
      }
      ctx.fillStyle = colors.mesaLight;
      ctx.fillRect(x, topY, FINE_PIXEL, FINE_PIXEL);
    } else if (pseudoRandom(Math.round(worldX / FINE_PIXEL), MESA_SEED + 5) < 0.3) {
      // Fallen stones on the slope.
      ctx.fillStyle = colors.mesaBand;
      const stoneY = topY + toFinePixel(pseudoRandom(worldX, MESA_SEED + 6) * height);
      ctx.fillRect(x, stoneY, FINE_PIXEL, FINE_PIXEL);
    }
  }
}
