// One scale for the scene (sizes.js), and the people who walk at the hours and in the weather that
// make sense (people.js).

import { afterEach, describe, expect, it } from "vitest";
import { getStepsPerMeter, metersToSteps } from "../src/background/drawing/sizes.js";
import { getGroupCountOut } from "../src/background/seasons/people.js";

afterEach(() => {
  history.replaceState(null, "", "/");
});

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

describe("getGroupCountOut", () => {
  it("lets all 4 groups walk by day", () => {
    expect(getGroupCountOut(12)).toBe(4);
  });

  it("lets 1 group walk in the late evening", () => {
    expect(getGroupCountOut(21.5)).toBe(1);
  });

  it("lets no one walk late at night", () => {
    expect(getGroupCountOut(2)).toBe(0);
  });

  it("sends fewer people out in the rain", () => {
    history.replaceState(null, "", "/?weather=rain");
    expect(getGroupCountOut(12)).toBe(2);
  });
});
