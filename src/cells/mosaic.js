// The Mosaic mode: each cell is a small stone tile (a tessera, like in the mosaics of old churches),
// with grout around it. The tiles are a little uneven in shape and in color. Each tile keeps its shape
// and its color shift from frame to frame, so nothing flickers.

// The pixels of a tile mask: grout, the face of the tile, and its lit top and left edge.
export const GROUT = 0;
export const FACE = 1;
export const LIT_EDGE = 2;

const SHAPE_COUNT = 16;
// How much a tile's color can differ from the cell color: all channels together, and each one alone.
const BRIGHTNESS_SPREAD = 0.24;
const CHANNEL_SPREAD = 0.1;

const shapesCache = new Map();
const shiftsCache = new Map();
const sharesCache = new Map();

// A number from a cell's column and row that looks random but is the same in every frame.
function hashCell(column, row) {
  let hash = Math.imul(column, 374761393) + Math.imul(row, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return (hash ^ (hash >>> 16)) >>> 0;
}

// SHAPE_COUNT tile masks of size x size pixels. The grout is on the right and the bottom of each cell.
// On a cell of 5 pixels or more, the sides of a tile move in a little and one corner is cut off.
export function getTileShapes(size) {
  if (shapesCache.has(size)) {
    return shapesCache.get(size);
  }
  const groutWidth = Math.max(1, Math.round(size / 7));
  const maxInset = size >= 5 ? Math.max(1, Math.floor(size / 10)) : 0;
  const shapes = [];
  for (let shape = 0; shape < SHAPE_COUNT; shape++) {
    const bits = hashCell(shape, 7919);
    const left = (bits & 3) % (maxInset + 1);
    const top = ((bits >>> 2) & 3) % (maxInset + 1);
    const right = size - groutWidth - (((bits >>> 4) & 3) % (maxInset + 1));
    const bottom = size - groutWidth - (((bits >>> 6) & 3) % (maxInset + 1));
    const mask = new Uint8Array(size * size);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const isEdge = size >= 6 && (y === top || x === left);
        mask[y * size + x] = isEdge ? LIT_EDGE : FACE;
      }
    }
    if (size >= 6) {
      const corner = (bits >>> 8) & 3;
      const x = corner & 1 ? right - 1 : left;
      const y = corner & 2 ? bottom - 1 : top;
      mask[y * size + x] = GROUT;
    }
    shapes.push(mask);
  }
  shapesCache.set(size, shapes);
  return shapes;
}

// The share of grout, face and lit edge pixels in the tiles of one size, on average over the shapes.
// The light rule in cell-view.js uses it to keep each tile as bright as its cell.
export function getTileShares(size) {
  if (sharesCache.has(size)) {
    return sharesCache.get(size);
  }
  const counts = [0, 0, 0];
  const shapes = getTileShapes(size);
  for (const mask of shapes) {
    for (const part of mask) {
      counts[part]++;
    }
  }
  const total = shapes.length * size * size;
  const shares = counts.map((count) => count / total);
  sharesCache.set(size, shares);
  return shares;
}

// For each cell of a grid: the shape of its tile, and a color factor for red, green and blue.
export function getTileShifts(columns, rows) {
  const key = columns + "x" + rows;
  if (shiftsCache.has(key)) {
    return shiftsCache.get(key);
  }
  const cellCount = columns * rows;
  const shapes = new Uint8Array(cellCount);
  const factors = new Float32Array(cellCount * 3);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cell = row * columns + column;
      const bits = hashCell(column, row);
      shapes[cell] = bits % SHAPE_COUNT;
      const brightness = 1 + (((bits >>> 4) & 255) / 255 - 0.5) * BRIGHTNESS_SPREAD;
      for (let channel = 0; channel < 3; channel++) {
        const channelBits = (bits >>> (12 + channel * 6)) & 63;
        factors[cell * 3 + channel] = brightness * (1 + (channelBits / 63 - 0.5) * CHANNEL_SPREAD);
      }
    }
  }
  const shifts = { shapes, factors };
  shiftsCache.set(key, shifts);
  return shifts;
}
