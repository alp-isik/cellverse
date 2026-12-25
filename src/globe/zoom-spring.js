// One step of a zoom that glides to its goal. It is a spring that never swings over: it keeps its speed when the goal moves, so a few
// notches of the wheel are one movement. It counts in parts of the height, so it feels the same from far and from near, and it gives
// the same way with 30, 60 or 120 frames a second.
const NEAR_ENOUGH = 0.002;
const SLOW_ENOUGH = 0.00002;

// now: { distance, speed }, with the speed in parts of the height for each ms. goal: a distance. stiffness: larger is faster, for
// each ms. Gives the next distance and speed, and isAtRest when the goal is reached.
export function stepZoom({ distance, speed }, goal, stiffness, ms) {
  const way = Math.log((distance - 1) / (goal - 1));
  const push = (speed + stiffness * way) * ms;
  const fade = Math.exp(-stiffness * ms);
  const left = (way + push) * fade;
  const nextSpeed = (speed - stiffness * push) * fade;
  const isAtRest = Math.abs(left) < NEAR_ENOUGH && Math.abs(nextSpeed) < SLOW_ENOUGH;
  return {
    distance: isAtRest ? goal : 1 + (goal - 1) * Math.exp(left),
    speed: nextSpeed,
    isAtRest,
  };
}
