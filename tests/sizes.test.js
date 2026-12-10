// One scale for the scene (sizes.js), and the people who walk at the hours and in the weather that
// make sense (people.js).

import { afterEach, describe, expect, it } from "vitest";
import { getStepsPerMeter, metersToSteps } from "../src/background/drawing/sizes.js";
import { getGroupsOut } from "../src/background/life/people.js";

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

describe("getGroupsOut", () => {
  it("lets all 4 groups walk by day", () => {
    expect(getGroupsOut(12)).toHaveLength(4);
    expect(getGroupsOut(19.9)).toHaveLength(4);
  });

  it("thins the park out one group an hour in the evening", () => {
    expect(getGroupsOut(20.5)).toHaveLength(3);
    expect(getGroupsOut(21.5)).toHaveLength(2);
    expect(getGroupsOut(22.5)).toHaveLength(1);
  });

  it("fills the park one group an hour in the early morning", () => {
    expect(getGroupsOut(5.5)).toHaveLength(1);
    expect(getGroupsOut(6.5)).toHaveLength(2);
  });

  it("sends the kid home first, and keeps the dog walkers out longest", () => {
    expect(getGroupsOut(20.5)).not.toContain(2);
    expect(getGroupsOut(22.5)).toEqual([0]);
  });

  it("lets no one walk late at night", () => {
    expect(getGroupsOut(2)).toEqual([]);
    expect(getGroupsOut(23.5)).toEqual([]);
  });

  it("sends fewer people out in the rain", () => {
    history.replaceState(null, "", "/?weather=rain");
    expect(getGroupsOut(12)).toHaveLength(2);
  });
});
