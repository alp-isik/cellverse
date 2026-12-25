// Which pictures show nothing. The real ones are saved as the canvas gives them: 128 x 72 pixels, one byte of light for each.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { isEmpty } from "../src/data/empty-picture.js";

const WIDTH = 128;
const HEIGHT = 72;

const toPixels = (lights) =>
  Uint8ClampedArray.from([...lights].flatMap((light) => [light, light, light, 255]));

// getLight(x, y): the light of a pixel, from 0 to 255.
const paint = (getLight) =>
  toPixels(
    Array.from({ length: WIDTH * HEIGHT }, (_, i) => getLight(i % WIDTH, Math.floor(i / WIDTH))),
  );

const load = (name) =>
  toPixels(readFileSync(new URL(`saved-answers/small-views/${name}.gray`, import.meta.url)));

test.each(["mount-st-helens-in-fog", "crater-lake-in-fog", "redoubt-in-a-black-night"])(
  "%s shows nothing",
  (name) => expect(isEmpty(load(name))).toBe(true),
);

test.each([
  "paradise-in-the-snow",
  "ny-alesund-at-night",
  "south-pole-by-day",
  "fuji-in-soft-light",
])("%s is worth a look", (name) => expect(isEmpty(load(name))).toBe(false));

test("an all white, grey or black picture shows nothing, also with noise or a lighter side", () => {
  for (const light of [0, 8, 128, 255]) {
    expect(isEmpty(paint(() => light))).toBe(true);
  }
  expect(isEmpty(paint((x, y) => 10 + ((x * 7 + y * 13) % 5)))).toBe(true);
  expect(isEmpty(paint((x) => 120 + x / 2))).toBe(true);
});

test("a name and a time at the edge of a fog picture make no view of it", () => {
  expect(isEmpty(paint((x, y) => (y < 6 && x < 60 && x % 2 ? 0 : 200)))).toBe(true);
});

test("a dark ridge in white snow, a sea at dusk and a few lamps in the night are worth a look", () => {
  const ridge = paint((x, y) => (Math.abs(y - 30 - 8 * Math.sin(x / 12)) < 3 ? 70 : 235));
  const sea = paint((x, y) => (y < 36 ? 62 - y / 4 : 34));
  const lamps = paint((x, y) => (y === 40 && [30, 52, 77, 101].includes(x) ? 90 : 9));
  for (const view of [ridge, sea, lamps]) {
    expect(isEmpty(view)).toBe(false);
  }
});
