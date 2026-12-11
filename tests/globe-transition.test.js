// The way between the Globe view and the scene, one timeline in seconds: the zoom (1.5 s, the disc
// grows 16 ** share², the point slides with an ease in and out), the fade over its last 0.35 s, and the
// sink of 60 grid steps in 1.5 s from the start of the fade, with an ease in and out. The way out plays
// it backward.

import { describe, expect, it } from "vitest";
import {
  TRANSITION_END_SECONDS,
  getGlobeOpacity,
  getSinkSteps,
  getZoomScale,
  getZoomSlide,
  isSceneOnTimeline,
  stepTimeline,
} from "../src/background/globe/globe-transition.js";

describe("the zoom", () => {
  it("grows the disc from 1 to 16 times, 2 times at half time", () => {
    expect(getZoomScale(0)).toBe(1);
    // 16 ** 0.25 = 2.
    expect(getZoomScale(0.75)).toBeCloseTo(2);
    expect(getZoomScale(1.5)).toBe(16);
    expect(getZoomScale(2.5)).toBe(16);
  });

  it("slides the point to the middle with an ease in and out", () => {
    expect(getZoomSlide(0)).toBe(0);
    // A quarter of the time: 0.25² * (3 - 0.5) = 0.15625.
    expect(getZoomSlide(0.375)).toBeCloseTo(0.15625);
    expect(getZoomSlide(0.75)).toBeCloseTo(0.5);
    expect(getZoomSlide(1.5)).toBe(1);
  });
});

describe("the fade", () => {
  it("shows only the globe until 1.15 s, half of each at 1.325 s, and only the scene from 1.5 s", () => {
    expect(getGlobeOpacity(0)).toBe(1);
    expect(getGlobeOpacity(1.1)).toBe(1);
    expect(getGlobeOpacity(1.325)).toBeCloseTo(0.5);
    expect(getGlobeOpacity(1.5)).toBeCloseTo(0);
    expect(getGlobeOpacity(2)).toBe(0);
  });

  it("needs the scene from the start of the fade", () => {
    expect(isSceneOnTimeline(1.1)).toBe(false);
    expect(isSceneOnTimeline(1.16)).toBe(true);
  });
});

describe("the sink", () => {
  it("starts 60 steps up with the fade, is half way at 1.9 s, and ends at 0 at 2.65 s", () => {
    expect(TRANSITION_END_SECONDS).toBeCloseTo(2.65);
    expect(getSinkSteps(0)).toBe(60);
    expect(getSinkSteps(1.15)).toBeCloseTo(60);
    // A quarter of the sink: 60 * (1 - 0.15625) = 50.625.
    expect(getSinkSteps(1.525)).toBeCloseTo(50.625);
    expect(getSinkSteps(1.9)).toBeCloseTo(30);
    expect(getSinkSteps(2.65)).toBeCloseTo(0);
    expect(getSinkSteps(4)).toBe(0);
  });

  it("is already moving when the zoom ends, so the motion does not stop", () => {
    const stepsPerFrame = getSinkSteps(1.5) - getSinkSteps(1.5 + 1 / 60);
    expect(stepsPerFrame).toBeGreaterThan(0.5);
  });
});

describe("stepTimeline", () => {
  it("goes forward on the way in and backward on the way out", () => {
    expect(stepTimeline(1, 1, 0.02)).toBeCloseTo(1.02);
    expect(stepTimeline(1, -1, 0.02)).toBeCloseTo(0.98);
  });

  it("goes at most 0.05 s in one frame, so a slow first frame of a new place does not jump", () => {
    expect(stepTimeline(1, 1, 0.3)).toBeCloseTo(1.05);
    expect(stepTimeline(1, 1, -1)).toBe(1);
  });

  it("stays between the still globe and the scene at rest", () => {
    expect(stepTimeline(2.64, 1, 0.05)).toBe(TRANSITION_END_SECONDS);
    expect(stepTimeline(0.01, -1, 0.05)).toBe(0);
  });

  it("on the way out, rises alone for 1.15 s, then fades the globe in and zooms out in 1.5 s", () => {
    let seconds = TRANSITION_END_SECONDS;
    let frames = 0;
    while (getGlobeOpacity(seconds) === 0) {
      seconds = stepTimeline(seconds, -1, 0.01);
      frames += 1;
    }
    // About 1.15 s in steps of 0.01 s.
    expect(Math.abs(frames - 115)).toBeLessThanOrEqual(1);
    expect(getSinkSteps(seconds)).toBeGreaterThan(50);
    // The globe shows first zoomed in almost 16 times.
    expect(getZoomScale(seconds)).toBeGreaterThan(15);
  });
});
