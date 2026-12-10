// The math of the cell view that does not draw: the grid of cells, and the character of each cell.

// The number of whole cells in a picture. A part at the right or the bottom that is smaller than
// a cell is left out.
export function getGridSize(width, height, cellSize) {
  return { columns: Math.floor(width / cellSize), rows: Math.floor(height / cellSize) };
}

// The brightness of a cell on one fixed scale, the same in every frame. To the power BRIGHTNESS_POWER,
// so the dark parts of the scene get a few more steps. A scale stretched to each frame's own darkest
// and brightest cell made the whole picture flicker by day: the darkest cell changes in each frame (a
// walker, a bird), and every other cell moved with it.
const BRIGHTNESS_POWER = 0.8;
// The number of steps in a level table, one per brightness byte.
const LEVEL_COUNT = 256;

function shapeBrightness(brightness) {
  return brightness ** BRIGHTNESS_POWER;
}

// The shaped brightness of each brightness byte, as a byte, worked out once: a power for each cell of
// each frame is too slow at cell 1.
const SHAPED_LEVELS = new Uint8Array(LEVEL_COUNT);
for (let level = 0; level < LEVEL_COUNT; level++) {
  SHAPED_LEVELS[level] = Math.round(shapeBrightness(level / (LEVEL_COUNT - 1)) * (LEVEL_COUNT - 1));
}

// The brightness of a color as a byte, as the eye sees it: green looks brightest, blue darkest. The
// weights are 0.2126, 0.7152 and 0.0722 in 256ths, so white gives 255.
function getBrightnessByte(red, green, blue) {
  return (54 * red + 183 * green + 19 * blue) >> 8;
}

// The share of the inked pixels in each character mask (see glyphs.js), from 0 to 1.
export function getInkShares(masks) {
  return masks.map((mask) => {
    let inked = 0;
    for (const bits of mask) {
      if (bits !== 0) {
        inked++;
      }
    }
    return inked / mask.length;
  });
}

// For each of the 256 brightness steps, the index of the character whose ink fits it best: its ink
// share as a part of the fullest character in the set. So a half-bright cell gets a character with
// half the ink in every mode, and no mode looks brighter than another.
export function makeLevelTable(inkShares) {
  const fullest = Math.max(...inkShares);
  const levels = new Uint8Array(LEVEL_COUNT);
  for (let level = 0; level < LEVEL_COUNT; level++) {
    const brightness = level / (LEVEL_COUNT - 1);
    let bestIndex = 0;
    let bestGap = Infinity;
    inkShares.forEach((share, index) => {
      const gap = Math.abs(share / fullest - brightness);
      if (gap < bestGap) {
        bestGap = gap;
        bestIndex = index;
      }
    });
    levels[level] = bestIndex;
  }
  return levels;
}

// Picks a character for each cell. pixels holds one color per cell (R, G, B, A). levels is a level
// table (see makeLevelTable). The answer goes into indexes, which the caller keeps from frame to
// frame, so no new memory is needed.
export function pickCharacters(pixels, cellCount, levels, indexes) {
  for (let cell = 0; cell < cellCount; cell++) {
    const i = cell * 4;
    indexes[cell] =
      levels[SHAPED_LEVELS[getBrightnessByte(pixels[i], pixels[i + 1], pixels[i + 2])]];
  }
}
