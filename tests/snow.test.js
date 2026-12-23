// @vitest-environment jsdom
// A long snowfall settles bit by bit, and starts again after it stopped.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getSnowfallShare } from "../src/world/weather/snow.js";
import { weather } from "../src/world/weather/weather.js";

const kindBefore = weather.kind;

afterEach(() => {
  weather.kind = kindBefore;
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

describe("getSnowfallShare", () => {
  it("grows for half an hour while it snows, and is 0 when it stops", () => {
    const clock = vi.spyOn(performance, "now");
    const getShareAfter = (minutes) => {
      clock.mockReturnValue(minutes * 60 * 1000);
      return getSnowfallShare();
    };
    expect(getShareAfter(0)).toBe(0);
    weather.kind = "snow";
    expect(getShareAfter(1)).toBe(0);
    const half = getShareAfter(16);
    expect(half).toBeGreaterThan(0.3);
    expect(half).toBeLessThan(0.7);
    expect(getShareAfter(31)).toBe(1);
    expect(getShareAfter(90)).toBe(1);
    weather.kind = "clear";
    expect(getShareAfter(91)).toBe(0);
    weather.kind = "snow";
    expect(getShareAfter(92)).toBe(0);
  });

  it("counts a test snow as a long one", () => {
    history.replaceState(null, "", "/?weather=snow");
    expect(getSnowfallShare()).toBe(1);
  });
});
