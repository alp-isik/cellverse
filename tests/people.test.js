// The walkers: nobody vanishes or pops up where a season meets the join next to it.

import { describe, expect, it } from "vitest";
import { WIDTH } from "../src/background/drawing/canvas.js";
import { getFootY, getWalkClock, getWalkerX } from "../src/background/life/people.js";
import { WORLD_SPACING } from "../src/background/world/layout.js";

// The world x of a season (0 to WIDTH), its join (to WORLD_SPACING) and the next season. Like
// camera.js, the season and the join draw the season's walker at x, and the join and the next season
// draw the next season's walker one season and one join further, at x + WORLD_SPACING.
const NEXT_SEASON_END = WORLD_SPACING + WIDTH;
const LARGEST_STEP = 2;

function getDrawnXs(groupIndex, gap, time) {
  const x = getWalkerX(groupIndex, gap, time);
  const nextX = x + WORLD_SPACING;
  const drawnXs = [];
  if (x >= 0 && x < WORLD_SPACING) {
    drawnXs.push(x);
  }
  if (nextX >= WIDTH && nextX < NEXT_SEASON_END) {
    drawnXs.push(nextX);
  }
  return drawnXs;
}

// True when every x has one in others a small step away, or stands at a far end of the two seasons,
// where the season next to them takes over.
function isEachNearOrAtFarEnd(xs, others) {
  return xs.every((x) => {
    const isAtFarEnd = x < LARGEST_STEP || x > NEXT_SEASON_END - LARGEST_STEP;
    return isAtFarEnd || others.some((other) => Math.abs(other - x) <= LARGEST_STEP);
  });
}

// Each group, and a walker 3 m behind the first one, like a family.
const WALKERS = [0, 1, 2, 3].flatMap((groupIndex) => [
  { groupIndex, gap: 0 },
  { groupIndex, gap: 3 },
]);

describe("getWalkerX", () => {
  it("moves each walker only a small step at a time, except at the far ends of the two seasons", () => {
    const timeStep = 0.05;
    for (const { groupIndex, gap } of WALKERS) {
      // 1000 seconds is more than one round of the slowest group.
      for (let time = 0; time < 1000; time += timeStep) {
        const before = getDrawnXs(groupIndex, gap, time);
        const after = getDrawnXs(groupIndex, gap, time + timeStep);
        expect(isEachNearOrAtFarEnd(after, before), `group ${groupIndex} pops up at ${time.toFixed(2)} s`).toBe(true);
        expect(isEachNearOrAtFarEnd(before, after), `group ${groupIndex} vanishes at ${time.toFixed(2)} s`).toBe(true);
      }
    }
  });
});

// The older couple (group 3) stops in the middle of each scene: on the bench where there is one.
describe("the couple's stop", () => {
  const benchMiddleLeft = 159.5;

  it("stands still at the stop for 20 seconds, then walks on to the left", () => {
    const stopX = getWalkerX(3, 0, 10);
    expect(stopX).toBeCloseTo(benchMiddleLeft);
    expect(getWalkerX(3, 0, 25)).toBeCloseTo(benchMiddleLeft);
    expect(getWalkClock(3, 15).isStopped).toBe(true);
    expect(getWalkClock(3, 30).isStopped).toBe(false);
    expect(getWalkerX(3, 0, 30)).toBeLessThan(benchMiddleLeft);
  });

  it("never stops the other groups", () => {
    for (let time = 0; time < 200; time += 1) {
      expect(getWalkClock(0, time)).toEqual({ seconds: time, isStopped: false });
    }
  });

  it("leaves the path only for the couple, near a bench they can sit on", () => {
    expect(getFootY(3, 160, true)).toBe(169.5);
    expect(getFootY(3, 160, false)).toBe(177);
    expect(getFootY(0, 160, true)).toBe(177);
    expect(getFootY(3, 100, true)).toBe(177);
  });

  // The walkers are drawn after the path light at x 176 (its foot at y 175) and the spring tulips left
  // of the bench (at x 151.5 and 153, their foot at y 170), so a walker there must stand in front.
  it("keeps the walk up to the bench in front of the path light and the tulips", () => {
    expect(getFootY(3, 176, true)).toBeGreaterThanOrEqual(175);
    expect(getFootY(3, 153, true)).toBeGreaterThan(170);
    expect(getFootY(3, 151.5, true)).toBeGreaterThan(170);
  });
});
