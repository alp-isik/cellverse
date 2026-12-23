// How long to wait before a failed request to an API is sent again: 1 minute after the first failure,
// then 2, 4, 8 and so on. So an API that is down, or limits the requests, is not asked every minute.
// What failed only because this device had no network is asked again as soon as the network is back.

const FIRST_RETRY_SECONDS = 60;
// The browser says "offline" a moment after the first requests fail.
const LATE_NOTE_MS = 2000;

// When the network went and came back, by the clock of the device.
let offlineAt = navigator.onLine ? Infinity : 0;
let onlineAt = -Infinity;
window.addEventListener("offline", () => (offlineAt = Date.now()));
window.addEventListener("online", () => (onlineAt = Date.now()));

function hasNetworkComeBackSince(failedAt) {
  return failedAt >= offlineAt - LATE_NOTE_MS && failedAt <= onlineAt;
}

// Waits so long, or until the network comes back.
function waitOrOnline(waitMs) {
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener("online", end);
      resolve();
    };
    const timer = setTimeout(end, waitMs);
    window.addEventListener("online", end);
  });
}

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
      await waitOrOnline(getRetryWaitSeconds(failures, firstSeconds) * 1000);
    }
  }
}

// True when a failed request, { failedAt, failures }, was long enough ago to ask again.
export function isTimeToAskAgain(failed, firstSeconds = FIRST_RETRY_SECONDS) {
  if (hasNetworkComeBackSince(failed.failedAt)) {
    return true;
  }
  const waitedMs = Date.now() - failed.failedAt;
  // Below 0, the clock of the device was set back since then.
  if (waitedMs < 0 || waitedMs > getRetryWaitSeconds(failed.failures, firstSeconds) * 1000) {
    return true;
  }
  return false;
}
