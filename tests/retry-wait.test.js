// Work that is done again after a failure.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keepTrying } from "../src/core/retry-wait.js";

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
});
