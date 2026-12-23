// @vitest-environment jsdom
// The answers of an API for each place, kept for the visit, with the wait after a failed request.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlaceAnswer } from "../src/core/place-cache.js";

afterEach(() => {
  vi.useRealTimers();
});

describe("getPlaceAnswer", () => {
  it("uses the saved answer and does not ask", () => {
    const answers = {};
    const ask = vi.fn();
    expect(getPlaceAnswer(answers, "a", () => "saved", ask)).toBe("saved");
    expect(answers.a).toBe("saved");
    expect(ask).not.toHaveBeenCalled();
  });

  it("asks once when nothing is saved, and gives null until the answer comes", () => {
    const answers = {};
    const ask = vi.fn(() => {
      answers.a = "asking";
    });
    expect(getPlaceAnswer(answers, "a", () => null, ask)).toBe(null);
    expect(getPlaceAnswer(answers, "a", () => null, ask)).toBe(null);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith(0);
    answers.a = "answer";
    expect(getPlaceAnswer(answers, "a", () => null, ask)).toBe("answer");
  });

  it("waits 1 minute after the first failure before it asks again", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
    const answers = { a: { failedAt: Date.now(), failures: 1 } };
    const ask = vi.fn();
    expect(getPlaceAnswer(answers, "a", () => null, ask)).toBe(null);
    expect(ask).not.toHaveBeenCalled();
    vi.setSystemTime(new Date("2026-12-10T12:01:01Z"));
    expect(getPlaceAnswer(answers, "a", () => null, ask)).toBe(null);
    expect(ask).toHaveBeenCalledWith(1);
  });
});
