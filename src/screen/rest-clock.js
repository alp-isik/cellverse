// When the screen may go quiet: some seconds after the last thing that someone did. It counts only, quiet-screen.js does the rest.
const WAIT_MS = 10 * 1000;
// Who used a button may want the next one.
const AFTER_CONTROL_MS = 15 * 1000;
// Who plays the tour wants to watch.
const IN_TOUR_MS = 5 * 1000;

// getNowMs: the clock.
export function createRestClock(getNowMs) {
  let inputAtMs = getNowMs();
  let controlAtMs = -Infinity;
  let isResting = false;

  return {
    isResting: () => isResting,
    wake(isControl) {
      inputAtMs = getNowMs();
      if (isControl) {
        controlAtMs = inputAtMs;
      }
      isResting = false;
    },
    // Runs again and again. isBusy: something needs the buttons, so the wait begins after it. What rests already goes on resting.
    step({ isBusy, isTour }) {
      const nowMs = getNowMs();
      if (isResting) {
        return;
      }
      if (isBusy) {
        inputAtMs = nowMs;
        return;
      }
      const endMs = isTour
        ? inputAtMs + IN_TOUR_MS
        : Math.max(inputAtMs + WAIT_MS, controlAtMs + AFTER_CONTROL_MS);
      isResting = nowMs >= endMs;
    },
  };
}
