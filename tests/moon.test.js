// @vitest-environment jsdom
// The moon phase from the date, and how much of the moon is lit.

import { describe, expect, it } from "vitest";
import { getMoonLight, getMoonPhase } from "../src/world/sky/moon.js";

describe("getMoonPhase", () => {
  it("gives a full moon on 24 November 2026", () => {
    expect(getMoonPhase(new Date("2026-11-24T12:00:00Z"))).toBeCloseTo(0.5, 1);
  });

  it("gives a new moon on 9 November 2026", () => {
    const phase = getMoonPhase(new Date("2026-11-09T12:00:00Z"));
    // Just before or just after the new moon: close to 0 or close to 1.
    expect(Math.min(phase, 1 - phase)).toBeLessThan(0.03);
  });
});

describe("getMoonLight", () => {
  it("gives no light at a new moon, half at a half moon, and all at a full moon", () => {
    expect(getMoonLight(0)).toBeCloseTo(0);
    expect(getMoonLight(0.25)).toBeCloseTo(0.5);
    expect(getMoonLight(0.5)).toBeCloseTo(1);
  });
});
