// A value that goes softly to where it should be: it starts slowly, stops slowly, and a new goal in the middle only
// bends its way. Nothing ever jumps.

// This close to its goal and this slow, it is there.
const NEAR = 0.001;
// A value is there (95 percent of the way) after this many "paces".
const ARRIVED = 4.74;

export function makeSpring(value) {
  return { value, speed: 0 };
}

// The pace that brings a value to its goal in so many seconds.
export function getPace(seconds) {
  return ARRIVED / seconds;
}

// Moves a spring for some seconds, and gives its value. The formula is the exact way of a spring that never swings over
// its goal from a standstill, so it is the same with many short frames and with a few long ones.
export function stepSpring(spring, goal, seconds, pace) {
  const away = spring.value - goal;
  const pull = (spring.speed + pace * away) * seconds;
  const fade = Math.exp(-pace * seconds);
  spring.speed = (spring.speed - pace * pull) * fade;
  spring.value = goal + (away + pull) * fade;
  if (Math.abs(spring.value - goal) < NEAR && Math.abs(spring.speed) < NEAR * pace) {
    setSpring(spring, goal);
  }
  return spring.value;
}

export function setSpring(spring, value) {
  Object.assign(spring, { value, speed: 0 });
  return value;
}
