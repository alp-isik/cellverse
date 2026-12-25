// Where the globe looks when it opens.
import { expect, test } from "vitest";
import { getFirstView } from "../src/globe/first-view.js";
import { toHalfTurn } from "../src/globe/sphere.js";
import { getSunHeight } from "../src/globe/sky/sun.js";

test("at every hour the line between day and night lies well in view", () => {
  for (const [month, day] of [
    [5, 21],
    [11, 25],
  ]) {
    for (let hour = 0; hour < 24; hour++) {
      const date = new Date(Date.UTC(2026, month, day, hour));
      // 90 degrees is the sun over the middle of the view, 0 is the line itself.
      const height = getSunHeight(date, getFirstView(date));
      expect(height).toBeGreaterThan(15);
      expect(height).toBeLessThan(55);
    }
  }
});

test("in the morning of Europe it looks at the side with the most cameras", () => {
  const { longitude } = getFirstView(new Date("2026-12-25T08:00:00Z"));
  expect(Math.abs(toHalfTurn(longitude - 15))).toBeLessThan(60);
});

test("the address can ask for a view", () => {
  const view = { latitude: 61, longitude: 25, distance: 2 };
  expect(getFirstView(new Date(), "?view=61,25,2")).toEqual(view);
});

test("an odd address gives the normal first view", () => {
  const date = new Date("2026-12-25T08:00:00Z");
  const odd = ["oslo,x,2", "61,25", "61,,2", "61,25,2,9", "91,25,2", "61,181,2", "61,25,1"];
  for (const text of [...odd, "61,25,-2", "61,25,Infinity", "61,25,1e9", ""]) {
    expect(getFirstView(date, `?view=${text}`), text).toEqual(getFirstView(date));
  }
});
