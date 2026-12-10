// One scale for the scene (sizes.js).

import { describe, expect, it } from "vitest";
import { getStepsPerMeter, metersToSteps } from "../src/background/drawing/sizes.js";

describe("getStepsPerMeter", () => {
  it("is 0 at the horizon, where things are far away", () => {
    expect(getStepsPerMeter(100)).toBe(0);
  });

  it("is bigger further down the screen, where things are close", () => {
    expect(getStepsPerMeter(170)).toBeGreaterThan(getStepsPerMeter(140));
  });

  it("makes the cabin door (2 m at y 156) about 12 steps tall, like its drawing", () => {
    expect(metersToSteps(2, 156)).toBe(12);
  });

  it("makes an adult at the front taller than the bench", () => {
    expect(metersToSteps(1.75, 177)).toBeGreaterThan(metersToSteps(0.9, 170));
  });
});
