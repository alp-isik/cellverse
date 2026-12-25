// The globe is drawn with fewer pixels only when it really moves too slowly.
import { expect, test } from "vitest";
import { createPixelSaver } from "../src/globe/pixel-saver.js";

function run(saver, count, msPerFrame, isMoving = true) {
  for (let i = 0; i < count; i++) {
    saver.isTooSlow(i * msPerFrame, isMoving);
  }
  return saver.getRatio();
}

test("60 frames a second keep all pixels", () => {
  expect(run(createPixelSaver(2), 200, 16.7)).toBe(2);
});

test("20 frames a second take pixels away, down to a limit", () => {
  expect(run(createPixelSaver(2), 20, 50)).toBe(1.5);
  expect(run(createPixelSaver(2), 500, 50)).toBeGreaterThanOrEqual(0.6);
});

test("a globe that stands still between two frames is not slow", () => {
  expect(run(createPixelSaver(2), 200, 100, false)).toBe(2);
});
