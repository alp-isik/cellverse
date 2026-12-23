// Runs before the tests of each file. A file in jsdom has no canvas drawing, so each canvas gets a stand-in context: it keeps
// the values set on it, like fillStyle, and every drawing call does nothing. The page's own canvas is
// there too, because canvas.js looks for it when it loads. Fetch fails for any outside host, and the timers of the page stop
// after the last test of a file.

import { afterAll, afterEach, expect } from "vitest";

const standInContext = new Proxy(
  {},
  {
    get: (values, name) => {
      if (name in values) {
        return values[name];
      }
      return () => {};
    },
    set: (values, name, value) => {
      values[name] = value;
      return true;
    },
  },
);
if (globalThis.document !== undefined) {
  HTMLCanvasElement.prototype.getContext = () => standInContext;
  document.body.innerHTML = '<canvas id="background"></canvas>';
}

// No unit test may reach an outside host: a test that does would use up the free limits of the real
// services (see tools/test-browser.js), and its answer would change from run to run. A test stubs
// fetch for the answers it needs. A request that still goes out to another host fails, and so does the
// test.
const outsideRequests = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (address, options) => {
  const url = new URL(
    address instanceof Request ? address.url : String(address),
    globalThis.location?.href,
  );
  if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    outsideRequests.push(url.origin);
    return Promise.reject(new TypeError("No outside requests in a unit test: " + url.origin));
  }
  return realFetch(address, options);
};
afterEach(() => {
  expect(outsideRequests.splice(0)).toEqual([]);
});

// The page looks at itself a few times a second and never stops. jsdom goes away after the last test, so a late look would
// find no window, and the run would fail now and then.
const intervals = [];
const realSetInterval = globalThis.setInterval;
globalThis.setInterval = (...args) => {
  const interval = realSetInterval(...args);
  intervals.push(interval);
  return interval;
};
afterAll(() => {
  intervals.forEach((interval) => clearInterval(interval));
});
