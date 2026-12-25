// Where the Earth stands on a wide window, from far and from near.
import { afterEach, expect, test, vi } from "vitest";

const HOME = 4.6;

async function load(isWide) {
  vi.resetModules();
  vi.stubGlobal("matchMedia", () => ({ matches: isWide }));
  return import("../src/globe/aside.js");
}

afterEach(() => vi.unstubAllGlobals());

test("the whole Earth stands at two thirds of a wide window, and in the middle of every other one", async () => {
  const { getShift } = await load(true);
  const middle = 1000 / 2 + getShift(1000, HOME, HOME);
  expect(middle).toBeGreaterThan(630);
  expect(middle).toBeLessThan(700);
  expect((await load(false)).getShift(1000, HOME, HOME)).toBe(0);
});

test("from nearer the Earth comes to the middle, and never goes back on the way", async () => {
  const { getShift } = await load(true);
  const shifts = [HOME, 4.2, 3.8, 3.4, 3, 2].map((far) => getShift(1000, far, HOME));
  expect(shifts).toEqual([...shifts].sort((a, b) => b - a));
  expect(shifts.at(-1)).toBe(0);
});
