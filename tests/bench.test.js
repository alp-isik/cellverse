// The bench hides the ground behind it, so nothing may rest there.

import { describe, expect, it } from "vitest";
import { isBehindBench } from "../src/background/drawing/bench.js";

describe("isBehindBench", () => {
  it("is true for a point inside the bench, from its top to its feet", () => {
    // A flower of the summer lake meadow that the bench hides.
    expect(isBehindBench({ x: 158, y: 165 })).toBe(true);
    expect(isBehindBench({ x: 155, y: 170 })).toBe(true);
  });

  it("is false beside, above or below the bench", () => {
    expect(isBehindBench({ x: 161, y: 149 })).toBe(false);
    expect(isBehindBench({ x: 150, y: 165 })).toBe(false);
    expect(isBehindBench({ x: 160, y: 172 })).toBe(false);
  });
});
