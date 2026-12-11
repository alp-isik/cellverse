// Runs before the tests. jsdom has no canvas drawing, so each canvas gets a stand-in context: it keeps
// the values set on it, like fillStyle, and every drawing call does nothing. The page's own canvas is
// there too, because canvas.js looks for it when it loads. And fetch fails for any outside host.

import { afterEach, expect } from "vitest";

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
HTMLCanvasElement.prototype.getContext = () => standInContext;
document.body.innerHTML = '<canvas id="background"></canvas>';

// No unit test may reach an outside host: a test that does would use up the free limits of the real
// services (see tools/test-browser.js), and its answer would change from run to run. A test stubs
// fetch for the answers it needs. A request that still goes out to another host fails, and so does the
// test.
const outsideRequests = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (address, options) => {
  const url = new URL(address instanceof Request ? address.url : String(address), location.href);
  if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    outsideRequests.push(url.origin);
    return Promise.reject(new TypeError("No outside requests in a unit test: " + url.origin));
  }
  return realFetch(address, options);
};
afterEach(() => {
  expect(outsideRequests.splice(0)).toEqual([]);
});
