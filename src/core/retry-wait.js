// How long to wait before a failed request to an API is sent again: 1 minute after the first failure,
// then 2, 4, 8 and so on. So an API that is down, or limits the requests, is not asked every minute.

const FIRST_RETRY_SECONDS = 60;

// The seconds to wait after failures failed requests in a row. firstSeconds: the wait after the first one.
export function getRetryWaitSeconds(failures, firstSeconds = FIRST_RETRY_SECONDS) {
  return firstSeconds * 2 ** (failures - 1);
}

// Does work until it goes well, and gives its answer. After each failure it waits as above. canGoOn(): false gives the last
// failure to the caller.
export async function keepTrying(work, { firstSeconds, canGoOn }) {
  for (let failures = 1; ; failures++) {
    try {
      return await work();
    } catch (error) {
      if (!canGoOn()) {
        throw error;
      }
      const waitMs = getRetryWaitSeconds(failures, firstSeconds) * 1000;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

// True when a failed request, { failedAt, failures }, was long enough ago to ask again.
export function isTimeToAskAgain(failed, firstSeconds = FIRST_RETRY_SECONDS) {
  if (Date.now() - failed.failedAt > getRetryWaitSeconds(failed.failures, firstSeconds) * 1000) {
    return true;
  }
  return false;
}
