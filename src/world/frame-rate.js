// How many times per second the picture is drawn (see onScreenFrame in frame-loop.js). A still view is drawn
// 30 times per second, to save power. While the globe turns or the picture changes, or while the day runs faster than the
// real time, it is drawn 60 times per second, so it stays smooth. On a slow
// device, where a drawing takes longer than SLOW_DRAWING_MS on average, that is 30 too, so a move
// stays even and does not stutter. The way between the globe and the scene is always 60: it lasts
// less than 3 seconds, its zoom frames take about as long as SLOW_DRAWING_MS, and it is there to look
// smooth.

const FRAMES_PER_SECOND = 30;
const MOVING_FRAMES_PER_SECOND = 60;
const SLOW_DRAWING_MS = 12;
const SLOW_MOVING_FRAMES_PER_SECOND = 30;

// isViewMoving is true while the globe turns or the picture changes. daySpeed is the page speed (see time.js):
// 0 is paused, 1 the real time. averageDrawingMs is how long a drawing takes on this device.
// isGlobeTransition is true on the way between the globe and the scene (see globe-transition.js).
export function getFramesPerSecond(
  isViewMoving,
  daySpeed,
  averageDrawingMs,
  isGlobeTransition = false,
) {
  if (isGlobeTransition) {
    return MOVING_FRAMES_PER_SECOND;
  }
  if (!isViewMoving && daySpeed <= 1) {
    return FRAMES_PER_SECOND;
  }
  if (averageDrawingMs > SLOW_DRAWING_MS) {
    return SLOW_MOVING_FRAMES_PER_SECOND;
  }
  return MOVING_FRAMES_PER_SECOND;
}
