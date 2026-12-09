// The walkers: nobody vanishes or pops up where a season meets the join next to it.

import { describe, expect, it } from "vitest";
import { getWalkerX } from "../src/background/life/people.js";

// The world x of a season (0 to 320), its join (320 to 480) and the next season (480 to 800). Like
// camera.js, the season and the join draw the season's walker at x, and the join and the next season
// draw the next season's walker one season and one join further, at x + 480.
const SEASON_END = 320;
const JOIN_END = 480;
const NEXT_SEASON_END = 800;

function getDrawnXs(groupIndex, gap, time) {
  const x = getWalkerX(groupIndex, gap, time);
  const drawnXs = [];
  if (x >= 0 && x < JOIN_END) {
    drawnXs.push(x);
  }
  if (x + JOIN_END >= SEASON_END && x + JOIN_END < NEXT_SEASON_END) {
    drawnXs.push(x + JOIN_END);
  }
  return drawnXs;
}

// Each group, and a walker 3 m behind the first one, like a family.
const WALKERS = [0, 1, 2, 3].flatMap((groupIndex) => [
  { groupIndex, gap: 0 },
  { groupIndex, gap: 3 },
]);

describe("getWalkerX", () => {
  it("moves each walker only a small step at a time, except at the far ends of the two seasons", () => {
    const timeStep = 0.05;
    const largestStep = 2;
    for (const { groupIndex, gap } of WALKERS) {
      // 1000 seconds is more than one round of the slowest group.
      for (let time = 0; time < 1000; time += timeStep) {
        const before = getDrawnXs(groupIndex, gap, time);
        const after = getDrawnXs(groupIndex, gap, time + timeStep);
        for (const x of after) {
          const isAtFarEnd = x < largestStep || x > NEXT_SEASON_END - largestStep;
          const isNearBefore = before.some((beforeX) => Math.abs(beforeX - x) <= largestStep);
          expect(isAtFarEnd || isNearBefore, `group ${groupIndex} pops up at x ${x.toFixed(1)} at ${time.toFixed(2)} s`).toBe(true);
        }
        for (const x of before) {
          const isAtFarEnd = x < largestStep || x > NEXT_SEASON_END - largestStep;
          const isNearAfter = after.some((afterX) => Math.abs(afterX - x) <= largestStep);
          expect(isAtFarEnd || isNearAfter, `group ${groupIndex} vanishes at x ${x.toFixed(1)} at ${time.toFixed(2)} s`).toBe(true);
        }
      }
    }
  });
});
