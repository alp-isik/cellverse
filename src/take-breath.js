// Lets the browser draw and answer between two pieces of long work.
export const takeBreath = () => new Promise((resolve) => setTimeout(resolve));

const LONGEST_WAIT_MS = 2000;
const WITHOUT_IDLE_MS = 200;

// Waits until the browser has nothing else to do. Safari cannot say that, so there it is a short pause.
export const takeRest = () =>
  new Promise((resolve) => {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(resolve, { timeout: LONGEST_WAIT_MS });
    } else {
      setTimeout(resolve, WITHOUT_IDLE_MS);
    }
  });
