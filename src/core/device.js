// What the browser tells about the visitor's device and settings.

// True when the visitor asked the system for less motion (prefers-reduced-motion). Then no tour starts by itself (see
// world/camera.js), the camera stands still, and lightning does not flash the whole screen (see painted/painted-state.js).
export function prefersLessMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// True for a phone or a tablet: its main pointer is a finger. It has less memory than a PC.
export function isTouchDevice() {
  return window.matchMedia("(pointer: coarse)").matches;
}

// True when the page runs as an installed app, without the browser's address bar.
export function isInstalledApp() {
  return window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
}
