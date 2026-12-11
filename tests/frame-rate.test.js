// The frame rate of the scene: 30 for a still scene, 60 while the camera moves or the day runs fast,
// and 30 on a slow device, but always 60 on the way between the globe and the scene.

import { describe, expect, it } from "vitest";
import { getFramesPerSecond } from "../src/background/frame-rate.js";

describe("getFramesPerSecond", () => {
  it("draws a still scene at the real time 30 times per second", () => {
    expect(getFramesPerSecond(false, 1, 5)).toBe(30);
  });

  it("draws 30 times per second while paused", () => {
    expect(getFramesPerSecond(false, 0, 5)).toBe(30);
  });

  it("draws 60 times per second while the day runs faster than the real time", () => {
    expect(getFramesPerSecond(false, 60, 5)).toBe(60);
    expect(getFramesPerSecond(false, 3600, 5)).toBe(60);
  });

  it("draws 60 times per second while the camera moves", () => {
    expect(getFramesPerSecond(true, 1, 5)).toBe(60);
  });

  it("draws 30 times per second on a slow device, also while it moves or the day runs fast", () => {
    expect(getFramesPerSecond(true, 1, 20)).toBe(30);
    expect(getFramesPerSecond(false, 60, 20)).toBe(30);
  });

  it("draws 60 times per second on the way between the globe and the scene, also on a slow device", () => {
    expect(getFramesPerSecond(true, 1, 5, true)).toBe(60);
    expect(getFramesPerSecond(true, 1, 20, true)).toBe(60);
    expect(getFramesPerSecond(false, 0, 20, true)).toBe(60);
  });
});
