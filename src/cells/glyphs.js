// A bitmap of each character: size x size pixels, where every pixel is all ones for ink or 0 for the
// background. cell-view.js uses it as a mask: (ink & mask) | (paper & ~mask).
// The block, dot and braille characters are drawn here as shapes, so they are sharp at every size and
// do not depend on a font. The other characters come from the font.

const INK = 0xffffffff;

// The share of ink of each shade block, drawn as an ordered dither (a 4 x 4 Bayer pattern).
const SHADE_SHARES = { "░": 0.25, "▒": 0.5, "▓": 0.75, "█": 1 };
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// The radius of each dot character, as a share of the cell size.
const DOT_RADII = { "·": 0.14, "•": 0.26, "●": 0.42 };

// The braille characters start here in Unicode. The 8 bits after it are the 8 dots.
const BRAILLE_START = 0x2800;
// The column and row of each braille dot bit: dots 1, 2, 3 on the left, 4, 5, 6 on the right, then
// 7 and 8 in the bottom row.
const BRAILLE_DOTS = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 1],
  [1, 2],
  [0, 3],
  [1, 3],
];

const FONT = 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", monospace';
// A character in the font has ink only where it is this solid, so the edges stay sharp.
const MIN_FONT_ALPHA = 110;

const masksCache = new Map();
let fontContext = null;

// The masks of a character set at one size, made once and kept.
export function getGlyphMasks(characters, size) {
  const key = characters + " " + size;
  if (!masksCache.has(key)) {
    masksCache.set(
      key,
      [...characters].map((character) => makeMask(character, size)),
    );
  }
  return masksCache.get(key);
}

function makeMask(character, size) {
  const code = character.codePointAt(0);
  if (character === " ") {
    return new Uint32Array(size * size);
  }
  if (Object.hasOwn(SHADE_SHARES, character)) {
    return makeShadeMask(SHADE_SHARES[character], size);
  }
  if (Object.hasOwn(DOT_RADII, character)) {
    return makeDotMask(DOT_RADII[character], size);
  }
  if (code >= BRAILLE_START && code < BRAILLE_START + 256) {
    return makeBrailleMask(code - BRAILLE_START, size);
  }
  return makeFontMask(character, size);
}

function makeShadeMask(share, size) {
  const mask = new Uint32Array(size * size);
  // On a big cell the dither pattern grows, so it reads as a pattern and not as a flat grey.
  const dotSize = Math.max(1, Math.floor(size / 8));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const threshold = BAYER[Math.floor(y / dotSize) % 4][Math.floor(x / dotSize) % 4];
      if (threshold < share * 16) {
        mask[y * size + x] = INK;
      }
    }
  }
  return mask;
}

// Inks the pixels whose middle lies in a circle. A circle too small to hold a pixel middle still
// inks the pixel under its center, so no dot vanishes on a small cell.
function inkCircle(mask, size, centerX, centerY, radius) {
  let isInked = false;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - centerX;
      const dy = y + 0.5 - centerY;
      if (dx * dx + dy * dy <= radius * radius) {
        mask[y * size + x] = INK;
        isInked = true;
      }
    }
  }
  if (!isInked) {
    const x = Math.min(size - 1, Math.floor(centerX));
    const y = Math.min(size - 1, Math.floor(centerY));
    mask[y * size + x] = INK;
  }
}

function makeDotMask(radiusShare, size) {
  const mask = new Uint32Array(size * size);
  inkCircle(mask, size, size / 2, size / 2, radiusShare * size);
  return mask;
}

// The 8 dots stand on a grid of 2 x 4 over the whole cell. A dot is a square a sixth of the cell
// wide, so the rows of dots stay apart and do not run together into lines.
function makeBrailleMask(dotBits, size) {
  const mask = new Uint32Array(size * size);
  const dotSize = Math.max(1, Math.round(size / 6));
  BRAILLE_DOTS.forEach(([column, row], bit) => {
    if ((dotBits & (1 << bit)) === 0) {
      return;
    }
    const left = Math.max(0, Math.round(((column + 0.5) * size) / 2 - dotSize / 2));
    const top = Math.max(0, Math.round(((row + 0.5) * size) / 4 - dotSize / 2));
    for (let y = top; y < Math.min(size, top + dotSize); y++) {
      for (let x = left; x < Math.min(size, left + dotSize); x++) {
        mask[y * size + x] = INK;
      }
    }
  });
  return mask;
}

function makeFontMask(character, size) {
  if (fontContext === null) {
    fontContext = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  }
  fontContext.canvas.width = size;
  fontContext.canvas.height = size;
  fontContext.font = `bold ${Math.round(size * 1.15)}px ${FONT}`;
  fontContext.textAlign = "center";
  fontContext.textBaseline = "middle";
  fontContext.fillStyle = "#ffffff";
  fontContext.fillText(character, size / 2, size / 2);
  const alpha = fontContext.getImageData(0, 0, size, size).data;
  const mask = new Uint32Array(size * size);
  for (let i = 0; i < mask.length; i++) {
    if (alpha[i * 4 + 3] >= MIN_FONT_ALPHA) {
      mask[i] = INK;
    }
  }
  return mask;
}
