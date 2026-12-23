// Work that can wait: it runs when the page has nothing to do.

// A page that is never idle does it after this long.
const LONGEST_WAIT_MS = 1000;

// Loads what may come next. Not for a visitor who asked the browser to save data.
export function prepareWhenIdle(work) {
  if (navigator.connection?.saveData) {
    return;
  }
  // Safari has no requestIdleCallback.
  if (window.requestIdleCallback === undefined) {
    setTimeout(work, 0);
    return;
  }
  window.requestIdleCallback(work, { timeout: LONGEST_WAIT_MS });
}
