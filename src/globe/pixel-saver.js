// Keeps the globe quick on a slow graphics card: when it moves with too few frames a second, it is drawn with fewer pixels. Not every
// slow globe has a slow card: a phone that saves power gives 30 frames a second with any number of pixels, and then all of them stay.
const SLOW_MS = 24;
const FRAMES = 12;
const STEP = 0.75;
const LEAST = 0.6;
// A longer wait is not one slow frame: the globe stood still, or the page was hidden.
const PAUSE_MS = 400;
// Fewer pixels help when a frame takes less than this part of its time before.
const FASTER = 0.9;
// A screen shows a frame only at its own beat, so the first step can help without a sign of it. The second one shows.
const MOST_STEPS = 2;

// fullRatio: the pixels of the screen for one CSS pixel.
export function createPixelSaver(fullRatio) {
  let full = fullRatio;
  // The part of the full ratio that is drawn.
  let share = 1;
  let lastMs = null;
  let times = [];
  // Steps down that did not help yet: { share, ms, steps }, with the share and the time of a frame before them.
  let trial = null;
  let isStopped = false;

  const getLeast = () => Math.min(1, LEAST / full);
  const stepDown = () => (share = Math.max(getLeast(), share * STEP));

  function judge(ms) {
    const isAtLeast = share <= getLeast();
    if (trial !== null && ms >= trial.ms * FASTER) {
      if (trial.steps < MOST_STEPS && !isAtLeast) {
        trial.steps += 1;
        stepDown();
      } else {
        share = trial.share;
        isStopped = true;
      }
      return true;
    }
    trial = null;
    if (ms < SLOW_MS || isAtLeast) {
      return false;
    }
    trial = { share, ms, steps: 1 };
    stepDown();
    return true;
  }

  return {
    getRatio: () => full * share,
    // Called in each frame. True when the ratio of pixels just changed.
    hasNewRatio(nowMs, isMoving) {
      const ms = nowMs - (lastMs ?? nowMs);
      lastMs = isMoving ? nowMs : null;
      if (isStopped || ms === 0 || ms > PAUSE_MS) {
        return false;
      }
      times.push(ms);
      if (times.length < FRAMES) {
        return false;
      }
      const middle = times.sort((a, b) => a - b)[FRAMES / 2];
      times = [];
      return judge(middle);
    },
    // Another screen or another zoom of the page. What helped the card still counts, and what was only tried does not.
    setFullRatio(next) {
      if (next === full) {
        return;
      }
      full = next;
      share = Math.max(getLeast(), trial?.share ?? share);
      trial = null;
      isStopped = false;
      times = [];
    },
  };
}
