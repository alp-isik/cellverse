// Where the Earth stands on a wide window, from far and from near.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createAside } from "../src/globe/aside.js";

const HOME = 4.6;
let isWide;

beforeEach(() => {
  isWide = true;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return isWide;
    },
  }));
});

afterEach(() => vi.unstubAllGlobals());

test("the whole Earth stands at a third of a wide window, and in the middle of every other one", () => {
  const aside = createAside();
  const middle = 1000 / 2 - aside.getShift(1000, HOME, HOME);
  expect(middle).toBeGreaterThan(300);
  expect(middle).toBeLessThan(370);
  expect(aside.isWhole()).toBe(true);
  isWide = false;
  expect(aside.getShift(1000, HOME, HOME)).toBe(0);
});

test("from nearer the Earth comes to the middle, and never goes back on the way", () => {
  const aside = createAside();
  const shifts = [HOME, 4.2, 3.8, 3.4, 3, 2].map((far) => aside.getShift(1000, far, HOME));
  expect(shifts).toEqual([...shifts].sort((a, b) => b - a));
  expect(shifts.at(-1)).toBe(0);
  expect(aside.isWhole()).toBe(false);
});

test("a place with words of its own brings the Earth to the middle, and it comes to rest there", () => {
  const aside = createAside();
  expect(aside.setRoom(false)).toBe(true);
  expect(aside.setRoom(false)).toBe(false);
  let ms = 0;
  while (aside.step((ms += 16)) && ms < 5000);
  expect(ms).toBeLessThan(2000);
  expect(aside.getShift(1000, HOME, HOME)).toBeCloseTo(0);
});
