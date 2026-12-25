// Where the Earth stands in the window, also when "About" covers a part of it.
import { expect, test } from "vitest";
import { createSeatGlide, getSeat } from "../src/globe/seat.js";

// How many pixels the whole Earth is wide.
function getEarthWidth(height, { distance }) {
  const depth = height / 2 / Math.tan((15 * Math.PI) / 180);
  return 2 * depth * Math.tan(Math.asin(1 / distance));
}

test("in a wide window the Earth stands in the middle, and fills most of the height", () => {
  const seat = getSeat(1440, 900);
  expect(seat).toMatchObject({ x: 720, y: 450 });
  expect(getEarthWidth(900, seat)).toBeCloseTo(738);
});

test("beside a window at the right it stands in the middle of the rest, as large as before", () => {
  const seat = getSeat(1440, 900, { right: 432, bottom: 0 });
  expect(seat).toMatchObject({ x: 504, y: 450, roomWidth: 1008 });
  expect(getEarthWidth(900, seat)).toBeCloseTo(738);
});

test("over a sheet on a phone all of it shows", () => {
  const seat = getSeat(390, 844, { right: 0, bottom: 456 });
  const half = getEarthWidth(844, seat) / 2;
  expect(seat.x).toBe(195);
  expect(seat.y - half).toBeGreaterThan(0);
  expect(seat.y + half).toBeLessThan(844 - 456);
});

test("the Earth glides to a new seat, and with no time it is there at once", () => {
  const seen = [];
  const glide = createSeatGlide(({ x }) => seen.push(x));
  glide.moveTo({ x: 100, y: 0, distance: 4 }, 0);
  expect(seen).toEqual([100]);
  expect(glide.step(0)).toBe(false);
  glide.moveTo({ x: 200, y: 0, distance: 4 }, 1000);
  glide.step(5000);
  glide.step(5500);
  expect(seen.at(-1)).toBeGreaterThan(100);
  expect(seen.at(-1)).toBeLessThan(200);
  glide.step(6000);
  expect(seen.at(-1)).toBe(200);
  expect(glide.step(6100)).toBe(false);
});
