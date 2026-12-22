// Number tools: pseudoRandom for patterns that must stay the same in every frame, random numbers from a
// fixed seed, a smooth easing curve, degrees to radians, and a value kept inside a range that goes
// around.

// Returns a number from 0 to 1 that looks random, but is always the same for the same x and y.
// Use it for patterns that must not change between frames.
export function pseudoRandom(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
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
