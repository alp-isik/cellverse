// What the browser tells about the visitor's device and settings.

// True when the visitor asked the system for less motion (prefers-reduced-motion). Then the camera
// jumps and does not slide (see world/camera.js), and lightning does not flash the whole screen
// (see weather/thunder.js).
export function prefersLessMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// True when the page runs as an installed app, without the browser's address bar.
export function isInstalledApp() {
  return window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
}
