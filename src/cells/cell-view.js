// The cell view: it reads a finished picture from a source canvas, splits it into square cells, and
// draws each cell on a target canvas in a display mode (see character-sets.js). Each cell takes the
// mean color of its part of the source. Use it as the last step of a frame, so the drawing code before
// it does not change.
//   const view = createCellView(targetCanvas);
//   view.draw(sourceCanvas, { mode: "ascii", cell: 3 }, screenWidth);
// Speed: the character and mosaic modes write all cells into one ImageData and put it on the target
// in one call. A bitmap of each character is made once per size (see glyphs.js). So the time follows
// the size of the target, not the number of cells.

import { getMode } from "./character-sets.js";
import { getGridSize, getInkShares, makeLevelTable, pickCharacters } from "./cell-math.js";
import { getGlyphMasks } from "./glyphs.js";
import { FACE, GROUT, LIT_EDGE, getTileShapes, getTileShares, getTileShifts } from "./mosaic.js";

// The character and mosaic modes draw the target at most this many pixels wide. CSS scales it up
// sharp. A wider target takes longer to write and shows little more.
const MAX_TARGET_WIDTH = 1920;
// The light rule: every cell gives off the same light as its part of the scene, so no mode is darker
// than Pixel. A character is this much brighter than its cell, and the paper behind it gets the rest
// of the light (see getPaper).
const INK_BOOST = 1.6;
// The tiles of the mosaic catch the light on their top and left edge.
const LIT_EDGE_BOOST = 1.2;
const LIT_EDGE_ADD = 10;
// The grout takes a little of the color around it, so it is darker at night.
const GROUT_SHARE = 0.25;
const GROUT_BASE = [16, 14, 12];

// The paper color of one channel, so that the ink on inkShare of the cell and the paper on the rest
// give the cell's own value on average: inkShare * ink + (1 - inkShare) * paper = value.
function getPaper(value, ink, inkShare) {
  if (inkShare >= 1) {
    return 0;
  }
  return Math.max(0, (value - inkShare * ink) / (1 - inkShare));
}

// The grout of a mosaic tile for one channel: dark, with a little of the cell color. Where the cell is
// so bright that the face and the lit edge are full and still give too little light, the grout gets
// the rest, so a tile in a bright sky is as bright as its cell.
function getTileGrout(value, base, shares) {
  const dark = value * GROUT_SHARE + base;
  const needed = (value - (shares[FACE] + shares[LIT_EDGE]) * 255) / shares[GROUT];
  return Math.min(255, Math.max(dark, needed));
}

// The face of a mosaic tile for one channel, so that the face, the lit edge (LIT_EDGE_BOOST times the
// face, plus LIT_EDGE_ADD) and the grout give the cell's own value on average. shares holds the share
// of each part of a tile at this size.
function getTileFace(value, grout, shares) {
  const rest = value - shares[GROUT] * grout - shares[LIT_EDGE] * LIT_EDGE_ADD;
  return Math.max(0, rest / (shares[FACE] + shares[LIT_EDGE] * LIT_EDGE_BOOST));
}

// One color as a 32-bit pixel of an ImageData. Every browser stores the bytes as R, G, B, A in memory,
// and the processors they run on read a 32-bit number with its lowest byte first, so R is the low byte.
function packColor(red, green, blue) {
  return (
    (255 << 24) | (Math.min(255, blue) << 16) | (Math.min(255, green) << 8) | Math.min(255, red)
  );
}

// The value count of one color channel.
const CHANNEL_VALUES = 256;
// The ink color of each channel value (see INK_BOOST).
const INK = new Uint8Array(CHANNEL_VALUES);
for (let value = 0; value < CHANNEL_VALUES; value++) {
  INK[value] = Math.min(255, value * INK_BOOST);
}

const inkCache = new Map();
const tileLightCache = new Map();

// For a character set at one size: its level table (see makeLevelTable), and for each character the
// paper color of each channel value (see getPaper). Made once and kept: the math for each channel of
// each cell is too slow at cell 1.
function getInk(characters, size, masks) {
  const key = characters + " " + size;
  if (!inkCache.has(key)) {
    const shares = getInkShares(masks);
    const papers = shares.map((share) => {
      const paper = new Uint8Array(CHANNEL_VALUES);
      for (let value = 0; value < CHANNEL_VALUES; value++) {
        paper[value] = getPaper(value, INK[value], share);
      }
      return paper;
    });
    inkCache.set(key, { levels: makeLevelTable(shares), papers });
  }
  return inkCache.get(key);
}

// For the mosaic tiles of one size: the grout and the face of each channel value, per channel (the
// grout base differs per channel). Made once and kept, like getInk.
function getTileLight(size) {
  if (!tileLightCache.has(size)) {
    const shares = getTileShares(size);
    const grouts = [];
    const faces = [];
    for (let channel = 0; channel < 3; channel++) {
      const grout = new Uint8Array(CHANNEL_VALUES);
      const face = new Float32Array(CHANNEL_VALUES);
      for (let value = 0; value < CHANNEL_VALUES; value++) {
        grout[value] = getTileGrout(value, GROUT_BASE[channel], shares);
        face[value] = getTileFace(value, grout[value], shares);
      }
      grouts.push(grout);
      faces.push(face);
    }
    tileLightCache.set(size, { grouts, faces });
  }
  return tileLightCache.get(size);
}

export function createCellView(target) {
  const targetContext = target.getContext("2d");
  const reader = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  let image = null;
  let imagePixels = null;
  // Kept from frame to frame, so a frame needs no new memory.
  let indexes = new Uint8Array(0);

  // Draws the source on the target in the look { mode, cell }. screenWidth is how many screen
  // pixels wide the target shows. Returns the grid: { columns, rows }.
  function draw(source, look, screenWidth) {
    const mode = getMode(look.mode);
    const grid = getGridSize(source.width, source.height, look.cell);
    if (mode.kind === "pixel") {
      drawPixels(source, grid, look.cell);
      return grid;
    }
    const pixels = readCells(source, grid, look.cell);
    const glyphSize = Math.max(
      1,
      Math.floor(Math.min(MAX_TARGET_WIDTH, screenWidth) / grid.columns),
    );
    prepareImage(grid.columns * glyphSize, grid.rows * glyphSize);
    if (mode.kind === "mosaic") {
      writeTiles(pixels, grid, glyphSize);
    } else {
      writeCharacters(pixels, grid, glyphSize, mode.characters);
    }
    targetContext.putImageData(image, 0, 0);
    return grid;
  }

  function setTargetSize(width, height) {
    if (target.width !== width || target.height !== height) {
      target.width = width;
      target.height = height;
    }
  }

  // Pixel mode: one target pixel per cell, in the mean color of the cell. CSS scales it up sharp.
  function drawPixels(source, grid, cellSize) {
    setTargetSize(grid.columns, grid.rows);
    targetContext.imageSmoothingEnabled = true;
    targetContext.imageSmoothingQuality = "high";
    targetContext.drawImage(
      source,
      0,
      0,
      grid.columns * cellSize,
      grid.rows * cellSize,
      0,
      0,
      grid.columns,
      grid.rows,
    );
  }

  // The mean color of each cell, as R, G, B, A bytes. The browser shrinks the source to one pixel
  // per cell, and the smoothing mixes the pixels of each cell.
  function readCells(source, grid, cellSize) {
    if (reader.canvas.width !== grid.columns || reader.canvas.height !== grid.rows) {
      reader.canvas.width = grid.columns;
      reader.canvas.height = grid.rows;
    }
    reader.imageSmoothingEnabled = true;
    reader.imageSmoothingQuality = "high";
    reader.drawImage(
      source,
      0,
      0,
      grid.columns * cellSize,
      grid.rows * cellSize,
      0,
      0,
      grid.columns,
      grid.rows,
    );
    return reader.getImageData(0, 0, grid.columns, grid.rows).data;
  }

  function prepareImage(width, height) {
    setTargetSize(width, height);
    if (image === null || image.width !== width || image.height !== height) {
      image = targetContext.createImageData(width, height);
      imagePixels = new Uint32Array(image.data.buffer);
    }
  }

  // Writes the character of each cell: every pixel of its bitmap gets the ink or the paper color.
  // The loop goes along the rows of the target, so it writes the memory in order.
  function writeCharacters(pixels, grid, glyphSize, characters) {
    const { columns, rows } = grid;
    const cellCount = columns * rows;
    if (indexes.length < cellCount) {
      indexes = new Uint8Array(cellCount);
    }
    const masks = getGlyphMasks(characters, glyphSize);
    const ink = getInk(characters, glyphSize, masks);
    pickCharacters(pixels, cellCount, ink.levels, indexes);
    const width = columns * glyphSize;
    const inkRow = new Int32Array(columns);
    const paperRow = new Int32Array(columns);
    const maskRow = new Array(columns);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const cell = row * columns + column;
        const i = cell * 4;
        const paper = ink.papers[indexes[cell]];
        inkRow[column] = packColor(INK[pixels[i]], INK[pixels[i + 1]], INK[pixels[i + 2]]);
        paperRow[column] = packColor(paper[pixels[i]], paper[pixels[i + 1]], paper[pixels[i + 2]]);
        maskRow[column] = masks[indexes[cell]];
      }
      for (let y = 0; y < glyphSize; y++) {
        let out = (row * glyphSize + y) * width;
        const maskStart = y * glyphSize;
        for (let column = 0; column < columns; column++) {
          const mask = maskRow[column];
          const ink = inkRow[column];
          const paper = paperRow[column];
          for (let x = 0; x < glyphSize; x++) {
            const bits = mask[maskStart + x];
            imagePixels[out++] = (ink & bits) | (paper & ~bits);
          }
        }
      }
    }
  }

  // Writes a mosaic tile for each cell: the face in the cell color with its own small shift, a lit
  // top and left edge, and the grout around it. Each cell has its 3 colors in a row of the palette,
  // in the order of the parts of a tile mask (GROUT, FACE, LIT_EDGE), so a mask value picks its color.
  function writeTiles(pixels, grid, glyphSize) {
    const { columns, rows } = grid;
    const shapes = getTileShapes(glyphSize);
    const light = getTileLight(glyphSize);
    const [groutReds, groutGreens, groutBlues] = light.grouts;
    const [faceReds, faceGreens, faceBlues] = light.faces;
    const shifts = getTileShifts(columns, rows);
    const width = columns * glyphSize;
    const palette = new Int32Array(columns * 3);
    const shapeRow = new Array(columns);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const cell = row * columns + column;
        const i = cell * 4;
        const f = cell * 3;
        const red = faceReds[pixels[i]] * shifts.factors[f];
        const green = faceGreens[pixels[i + 1]] * shifts.factors[f + 1];
        const blue = faceBlues[pixels[i + 2]] * shifts.factors[f + 2];
        palette[column * 3 + GROUT] = packColor(
          groutReds[pixels[i]],
          groutGreens[pixels[i + 1]],
          groutBlues[pixels[i + 2]],
        );
        palette[column * 3 + FACE] = packColor(red | 0, green | 0, blue | 0);
        palette[column * 3 + LIT_EDGE] = packColor(
          (red * LIT_EDGE_BOOST + LIT_EDGE_ADD) | 0,
          (green * LIT_EDGE_BOOST + LIT_EDGE_ADD) | 0,
          (blue * LIT_EDGE_BOOST + LIT_EDGE_ADD) | 0,
        );
        shapeRow[column] = shapes[shifts.shapes[cell]];
      }
      for (let y = 0; y < glyphSize; y++) {
        let out = (row * glyphSize + y) * width;
        const shapeStart = y * glyphSize;
        for (let column = 0; column < columns; column++) {
          const shape = shapeRow[column];
          const colors = column * 3;
          for (let x = 0; x < glyphSize; x++) {
            imagePixels[out++] = palette[colors + shape[shapeStart + x]];
          }
        }
      }
    }
  }

  return { draw };
}
