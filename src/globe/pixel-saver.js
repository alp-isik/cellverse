// Keeps the globe quick on a slow graphics card: when it moves with too few frames a second, it is drawn with fewer pixels.
const SLOW_MS = 24;
const FRAMES = 12;
const STEP = 0.75;
const LEAST = 0.6;
// A longer wait is not one slow frame: the globe stood still, or the page was hidden.
const PAUSE_MS = 400;

export function createPixelSaver(ratio) {
  let lastMs = null;
  let times = [];

  // Called in each frame. True when the ratio of pixels just went down.
  function isTooSlow(nowMs, isMoving) {
    const ms = nowMs - (lastMs ?? nowMs);
    lastMs = isMoving ? nowMs : null;
    if (ms === 0 || ms > PAUSE_MS) {
      return false;
    }
    times.push(ms);
    if (times.length < FRAMES) {
      return false;
    }
    const middle = times.sort((a, b) => a - b)[FRAMES / 2];
    times = [];
    if (middle < SLOW_MS || ratio <= LEAST) {
      return false;
    }
    ratio = Math.max(LEAST, ratio * STEP);
    return true;
  }

  return { getRatio: () => ratio, isTooSlow };
}
