// How long to wait before a failed request to an API is sent again: 1 minute after the first failure,
// then 2, 4, 8 and so on. So an API that is down, or limits the requests, is not asked every minute.

const FIRST_RETRY_SECONDS = 60;

// The seconds to wait after failures failed requests in a row.
export function getRetryWaitSeconds(failures) {
  return FIRST_RETRY_SECONDS * 2 ** (failures - 1);
}

// True when a failed request, { failedAt, failures }, was long enough ago to ask again.
export function isTimeToAskAgain(failed) {
  if (Date.now() - failed.failedAt > getRetryWaitSeconds(failed.failures) * 1000) {
    return true;
  }
  return false;
}
