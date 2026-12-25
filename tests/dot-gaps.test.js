// Which dots have room, checked with places whose way apart is known.
import { expect, test } from "vitest";
import { getGaps } from "../src/globe/dot-gaps.js";
import { toPoints } from "../src/globe/sphere.js";

const at = (longitude) => ({ latitude: 0, longitude });
// On a ball of size 1, places so many degrees apart are so far from each other in a straight line.
const apart = (degrees) => 2 * Math.sin((degrees * Math.PI) / 360);

test("an important dot keeps its room, and the one beside it waits", () => {
  const gaps = getGaps(toPoints([at(0), at(1), at(40)]), [0, 1, 0]);
  expect(gaps[1]).toBeGreaterThan(2);
  expect(gaps[2]).toBeCloseTo(apart(39), 4);
  expect(gaps[0]).toBeCloseTo(apart(1), 4);
});

test("the dots that show from any height are never closer than the gap", () => {
  const places = Array.from({ length: 60 }, (_, i) => at(i * 1.7));
  const points = toPoints(places);
  const gaps = getGaps(points, new Array(60).fill(0));
  for (const least of [apart(2), apart(5), apart(20)]) {
    const shown = places.filter((_, i) => gaps[i] >= least).map(({ longitude }) => longitude);
    const steps = shown.slice(1).map((longitude, i) => apart(longitude - shown[i]));
    expect(shown.length).toBeGreaterThan(1);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(least - 0.0001);
  }
});

test("two cameras at the same place: one of them has a dot", () => {
  const gaps = getGaps(toPoints([at(10), at(10)]), [0, 0]);
  expect([...gaps].sort()).toEqual([0, 9]);
});
