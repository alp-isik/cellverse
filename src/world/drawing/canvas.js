// The canvas #background and its grid. The globe without a graphics card and the plain sky are drawn on it. The paintings and
// the painted globe have canvases of their own, and use its size and its scale.

// The screen shows a grid of 320 x 180 steps, and the canvas has 2 pixels for each step. VIEW_TOP: so many rows of the sky lie
// over the top of the screen. The places of the sun and the moon count them too (see getPlaceInPicture in sky/sun.js).
export const WIDTH = 320;
export const HEIGHT = 180;
export const VIEW_TOP = 8;
export const HORIZON_Y = 100;
export const PIXELS_PER_STEP = 2;

export const canvas = document.getElementById("background");
canvas.width = WIDTH * PIXELS_PER_STEP;
canvas.height = HEIGHT * PIXELS_PER_STEP;
// Every drawing call uses grid steps. The canvas turns them into canvas pixels.
export const ctx = canvas.getContext("2d");
ctx.scale(PIXELS_PER_STEP, PIXELS_PER_STEP);

// How many screen pixels make one canvas pixel. The canvas covers the window (object-fit: cover), so
// a window with another shape than the canvas shows only the middle of it.
export function getCoverScale() {
  return Math.max(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
}
