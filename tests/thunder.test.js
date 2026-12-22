// The lightning: when it strikes, and how often its light flickers.

import { describe, expect, it } from "vitest";
import { getStrike } from "../src/world/weather/thunder.js";

// More than 3 flashes in a second can hurt (WCAG 2.2, 2.3.1).
describe("getStrike", () => {
  it("never flashes more than 3 times in a second", () => {
    const starts = [];
    let before = 0;
    for (let time = 0; time < 600; time += 0.01) {
      const { fade } = getStrike(time);
      if (fade > before + 0.05) {
        starts.push(time);
      }
      before = fade;
    }
    expect(starts.length).toBeGreaterThan(60);
    for (let i = 3; i < starts.length; i++) {
      expect(starts[i] - starts[i - 3]).toBeGreaterThan(1);
    }
  });
});
