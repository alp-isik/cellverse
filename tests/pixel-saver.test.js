// The globe is drawn with fewer pixels only when it really moves too slowly, and only when fewer pixels help.
import { expect, test } from "vitest";
import { createPixelSaver } from "../src/globe/pixel-saver.js";

// getMs: the time of a frame at this ratio of pixels.
function run(saver, count, getMs, isMoving = true) {
  let nowMs = 0;
  for (let i = 0; i < count; i++) {
    saver.hasNewRatio(nowMs, isMoving);
    nowMs += getMs(saver.getRatio());
  }
  return saver.getRatio();
}

// A card that needs so long for a frame at a ratio of 2.
const slowCard = (msAtTwo) => (ratio) => 2 + (msAtTwo - 2) * (ratio / 2) ** 2;
const BEAT_MS = 1000 / 60;
const atBeat = (getMs) => (ratio) => Math.ceil(getMs(ratio) / BEAT_MS) * BEAT_MS;

test("60 frames a second keep all pixels", () => {
  expect(run(createPixelSaver(2), 200, () => BEAT_MS)).toBe(2);
});

test("an even 30 frames a second, as in power saving, keep all pixels", () => {
  const saver = createPixelSaver(2);
  expect(run(saver, 200, () => 1000 / 30)).toBe(2);
  // It does not try again and again.
  const ratios = new Set();
  run(saver, 200, (ratio) => ratios.add(ratio) && 1000 / 30);
  expect([...ratios]).toEqual([2]);
});

test("a slow card gets fewer pixels until it is quick, and keeps them", () => {
  const ratio = run(createPixelSaver(2), 500, slowCard(50));
  expect(ratio).toBeLessThan(1.5);
  expect(slowCard(50)(ratio)).toBeLessThan(24);
});

test("a very slow card gets fewer pixels, down to a limit", () => {
  const ratio = run(createPixelSaver(2), 500, slowCard(300));
  expect(ratio).toBeGreaterThanOrEqual(0.6);
  expect(ratio).toBeLessThan(0.7);
});

test("a slow card on a screen that shows frames only at its beat gets fewer pixels too", () => {
  const getMs = atBeat(slowCard(33));
  const ratio = run(createPixelSaver(2), 500, getMs);
  expect(ratio).toBeLessThan(2);
  expect(getMs(ratio)).toBeCloseTo(BEAT_MS);
});

test("a globe that stands still between two frames is not slow", () => {
  expect(run(createPixelSaver(2), 200, () => 100, false)).toBe(2);
});

test("another screen has its own pixels, and a slow card keeps its smaller part of them", () => {
  const quick = createPixelSaver(1);
  quick.setFullRatio(2);
  expect(quick.getRatio()).toBe(2);

  const slow = createPixelSaver(2);
  const part = run(slow, 500, slowCard(50)) / 2;
  slow.setFullRatio(1.5);
  expect(slow.getRatio()).toBeCloseTo(1.5 * part);
});

test("another screen in the middle of a try takes no pixels away", () => {
  const saver = createPixelSaver(2);
  expect(run(saver, 14, () => 1000 / 30)).toBe(1.5);
  saver.setFullRatio(1);
  expect(saver.getRatio()).toBe(1);
});

test("a globe that kept its pixels gets a new try on another screen", () => {
  const saver = createPixelSaver(1);
  expect(run(saver, 200, () => 1000 / 30)).toBe(1);
  saver.setFullRatio(2);
  expect(run(saver, 500, slowCard(50))).toBeLessThan(1.5);
});
