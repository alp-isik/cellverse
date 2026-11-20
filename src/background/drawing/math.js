// Number tools: random points, pseudoRandom for patterns that must stay the same in every frame,
// a smooth easing curve, and degrees to radians.

function makeRandomPoints(count, minY, maxY) {
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push({
      x: Math.floor(Math.random() * WIDTH),
      y: Math.floor(minY + Math.random() * (maxY - minY)),
      length: 3 + Math.floor(Math.random() * 6),
    });
  }
  return points;
}

// Returns a number from 0 to 1 that looks random, but is always the same for the same x and y.
// Use it for patterns that must not change between frames.
function pseudoRandom(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

// Runs makePart while Math.random gives a fixed row of numbers that starts from seed.
// The same seed makes the same random part again, for example a copied tree after a reload.
// After makePart, Math.random works as before. The formula is "mulberry32", a common small one.
function withSeededRandom(seed, makePart) {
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
function easeInOut(progress) {
  return progress * progress * (3 - 2 * progress);
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}
