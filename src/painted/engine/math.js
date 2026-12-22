// Small math that every part of the engine uses: colors, fixed random numbers, and a soft edge in pixels.

export const DAY_SECONDS = 24 * 3600;

// A 4 x 4 pattern of thresholds: it turns a soft edge into a pattern of whole pixels.
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// From 0 to 1: for an edge that is soft all the way.
export function getWideDither(x, y) {
  return DITHER[(y & 3) * 4 + (x & 3)];
}

// From 0.3 to 0.7: a thin edge of pattern between two flat tones, and not a mesh over everything.
export function getDither(x, y) {
  return 0.3 + 0.4 * getWideDither(x, y);
}

// A fixed random number from 0 to 1 for a pair of whole numbers.
export function getRandom(a, b) {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function soften(t) {
  return t * t * (3 - 2 * t);
}

// Soft random hills from 0 to 1: the same place always has the same height.
export function getNoise(x, y) {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const right = soften(x - column);
  const down = soften(y - row);
  const top = getRandom(column, row) * (1 - right) + getRandom(column + 1, row) * right;
  const bottom = getRandom(column, row + 1) * (1 - right) + getRandom(column + 1, row + 1) * right;
  return top * (1 - down) + bottom * down;
}

export function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

// 0 before from, 1 after to, and a soft step between them. from may be bigger than to.
export function step(value, from, to) {
  return soften(clamp((value - from) / (to - from)));
}

export function toRgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

export function toHex(color) {
  return (
    "#" +
    color
      .map((value) =>
        Math.round(Math.min(255, Math.max(0, value)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export function mix(color, other, amount) {
  return [
    color[0] + (other[0] - color[0]) * amount,
    color[1] + (other[1] - color[1]) * amount,
    color[2] + (other[2] - color[2]) * amount,
  ];
}

export function scale(color, red, green = red, blue = red) {
  return [color[0] * red, color[1] * green, color[2] * blue];
}

export function getLightness([r, g, b]) {
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255;
}

// One number for a color and its kind (see KIND), in the byte order of a canvas and of a texture.
export function pack([r, g, b], kind = 0) {
  const byte = (value) => (value < 0 ? 0 : value > 255 ? 255 : (value + 0.5) | 0);
  return ((kind << 24) | (byte(b) << 16) | (byte(g) << 8) | byte(r)) >>> 0;
}
