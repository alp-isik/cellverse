// True when the visitor asked the system for less motion (prefers-reduced-motion). Then the camera
// jumps and does not slide (see world/camera.js), and lightning does not flash the whole screen
// (see weather/thunder.js).
export function prefersLessMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
