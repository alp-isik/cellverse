// Number tools: random points, pseudoRandom for patterns that must stay the same in every frame,
// a smooth easing curve, degrees to radians, a value kept inside a range that goes around, and the
// points that fall in a strip of a join.

import { WIDTH } from "./canvas.js";

// Random points, for example for stars or flowers. seed gives each list its own fixed row of random
// numbers (see withSeededRandom), so the points do not depend on the order the files load in.
export function makeRandomPoints(count, minY, maxY, seed) {
  return withSeededRandom(seed, () => {
    const points = [];
    for (let i = 0; i < count; i++) {
      points.push({
        x: Math.floor(Math.random() * WIDTH),
        y: Math.floor(minY + Math.random() * (maxY - minY)),
        length: 3 + Math.floor(Math.random() * 6),
      });
    }
    return points;
  });
}

// Returns a number from 0 to 1 that looks random, but is always the same for the same x and y.
// Use it for patterns that must not change between frames.
export function pseudoRandom(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

// Runs makePart while Math.random gives a fixed row of numbers that starts from seed.
// The same seed makes the same random part again, for example a copied tree after a reload.
// After makePart, Math.random works as before. The formula is "mulberry32", a common small one.
export function withSeededRandom(seed, makePart) {
  const realRandom = Math.random;
  let state = seed;
  Math.random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return makePart();
  } finally {
    Math.random = realRandom;
  }
}

// Starts slow, moves fast in the middle and ends slow. progress goes from 0 to 1.
export function easeInOut(progress) {
  return progress * progress * (3 - 2 * progress);
}

// value kept from 0 up to length, also below 0, for things that go around: wrap(-1, 24) is 23.
export function wrap(value, length) {
  return ((value % length) + length) % length;
}

export function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// The points of a season's ground details (like flowers or fallen leaves), for a strip of a join from
// fromX to toX, in the season's own x: the points with an x from 0 up to the strip's width, moved into
// the strip, and only those below the ground edge (getGroundTopY), so none lie on the water.
export function getPointsInStrip(points, fromX, toX, getGroundTopY) {
  const width = toX - fromX;
  return points
    .filter((point) => point.x < width)
    .map((point) => ({ ...point, x: point.x + fromX }))
    .filter((point) => point.y >= getGroundTopY(point.x) + 2);
}
