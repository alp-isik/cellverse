// When the weather request fails, the clock asks again after a minute.

import { afterEach, describe, expect, it, vi } from "vitest";
import { refreshWeather } from "../src/background/weather/weather.js";

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("refreshWeather", () => {
  it("asks again after a minute when the request fails", async () => {
    vi.useFakeTimers();
    const failingFetch = vi.fn().mockRejectedValue(new Error("No network"));
    vi.stubGlobal("fetch", failingFetch);

    await refreshWeather();
    expect(failingFetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(59000);
    expect(failingFetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(failingFetch).toHaveBeenCalledTimes(2);
  });
});
