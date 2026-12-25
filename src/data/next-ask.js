// When a service is asked the next time. An answer that did not come is asked for again after a minute, and at once when the browser is
// online again.
const RETRY_MS = 60 * 1000;

export function createNextAsk() {
  let askedAtMs = 0;
  let waitMs = 0;
  let hasFailed = false;

  addEventListener("online", () => {
    if (hasFailed) {
      waitMs = 0;
    }
  });

  return {
    isDue: () => Date.now() - askedAtMs >= waitMs,
    // nextMs: so long after this question the next one is due.
    asks(nextMs) {
      askedAtMs = Date.now();
      waitMs = nextMs;
      hasFailed = false;
    },
    fails() {
      waitMs = RETRY_MS;
      hasFailed = true;
    },
  };
}
