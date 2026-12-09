// The math of the cell view that does not draw: the grid of cells, and the character of each cell.

// The number of whole cells in a picture. A part at the right or the bottom that is smaller than
// a cell is left out.
export function getGridSize(width, height, cellSize) {
  return { columns: Math.floor(width / cellSize), rows: Math.floor(height / cellSize) };
}

// The brightness of a color from 0 to 1, as the eye sees it: green looks brightest, blue darkest.
export function getBrightness(red, green, blue) {
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
}

// The brightness stretched to the frame's own darkest and brightest cell, then the square root, so
// the dark parts of the scene get more steps.
export function shapeBrightness(brightness, darkest, brightest) {
  const range = Math.max(brightest - darkest, 0.001);
  return Math.sqrt((brightness - darkest) / range);
}

// The index in a character set of characterCount characters, for a shaped brightness from 0 to 1.
export function getCharacterIndex(shaped, characterCount) {
  return Math.min(characterCount - 1, Math.floor(shaped * characterCount));
}

// Picks a character for each cell. pixels holds one color per cell (R, G, B, A). The answer goes
// into indexes and shaped, which the caller keeps from frame to frame, so no new memory is needed.
export function pickCharacters(pixels, cellCount, characterCount, indexes, shaped) {
  let darkest = 1;
  let brightest = 0;
  for (let cell = 0; cell < cellCount; cell++) {
    const i = cell * 4;
    const brightness = getBrightness(pixels[i], pixels[i + 1], pixels[i + 2]);
    shaped[cell] = brightness;
    if (brightness < darkest) {
      darkest = brightness;
    }
    if (brightness > brightest) {
      brightest = brightness;
    }
  }
  for (let cell = 0; cell < cellCount; cell++) {
    shaped[cell] = shapeBrightness(shaped[cell], darkest, brightest);
    indexes[cell] = getCharacterIndex(shaped[cell], characterCount);
  }
}
