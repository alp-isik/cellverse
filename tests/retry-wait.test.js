// @vitest-environment jsdom
// Work that is done again after a failure.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isTimeToAskAgain, keepTrying } from "../src/core/retry-wait.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("work that keeps trying", () => {
  it("waits 4 seconds, then 8, and gives the answer when it goes well", async () => {
    let tries = 0;
    const answer = keepTrying(
      async () => {
        tries += 1;
        if (tries < 3) {
          throw new Error("No line.");
        }
        return "art";
      },
      { firstSeconds: 4, canGoOn: () => true },
    );
    await vi.advanceTimersByTimeAsync(3900);
    expect(tries).toBe(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(tries).toBe(2);
    await vi.advanceTimersByTimeAsync(7800);
    expect(tries).toBe(2);
    await vi.advanceTimersByTimeAsync(200);
    expect(await answer).toBe("art");
  });

  it("gives the failure when nobody needs it any more", async () => {
    const work = () => Promise.reject(new Error("No line."));
    const answer = keepTrying(work, { firstSeconds: 4, canGoOn: () => false });
    await expect(answer).rejects.toThrow("No line.");
  });

  it("goes on at once when the network comes back", async () => {
    const work = vi.fn().mockRejectedValueOnce(new Error("No line.")).mockResolvedValue("art");
    const answer = keepTrying(work, { firstSeconds: 60, canGoOn: () => true });
    await vi.advanceTimersByTimeAsync(1000);
    window.dispatchEvent(new Event("online"));
    expect(await answer).toBe("art");
  });
});

describe("a failed request", () => {
  it("is sent again at once when the clock of the computer was set back", () => {
    const failed = { failedAt: Date.now(), failures: 1 };
    vi.setSystemTime(Date.now() - 5 * 3600 * 1000);
    expect(isTimeToAskAgain(failed)).toBe(true);
  });

  it("is sent again as soon as the network is back, when it failed without one", () => {
    window.dispatchEvent(new Event("offline"));
    vi.advanceTimersByTime(1000);
    const failed = { failedAt: Date.now(), failures: 5 };
    vi.advanceTimersByTime(1000);
    expect(isTimeToAskAgain(failed)).toBe(false);
    window.dispatchEvent(new Event("online"));
    expect(isTimeToAskAgain(failed)).toBe(true);
    // The next failure waits again.
    vi.advanceTimersByTime(10);
    expect(isTimeToAskAgain({ failedAt: Date.now(), failures: 6 })).toBe(false);
  });

  it("still waits after a no of the service, also when the network goes and comes back", () => {
    const failed = { failedAt: Date.now(), failures: 1 };
    vi.advanceTimersByTime(20000);
    window.dispatchEvent(new Event("offline"));
    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new Event("online"));
    expect(isTimeToAskAgain(failed)).toBe(false);
    vi.advanceTimersByTime(40000);
    expect(isTimeToAskAgain(failed)).toBe(true);
  });
});
