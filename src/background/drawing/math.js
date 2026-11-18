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

// Starts slow, moves fast in the middle and ends slow. progress goes from 0 to 1.
function easeInOut(progress) {
  return progress * progress * (3 - 2 * progress);
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}
