// The walkers: nobody vanishes or pops up where a season meets the join next to it, and the people who
// walk at the hours and in the weather that make sense.

import { afterEach, describe, expect, it } from "vitest";
import { WIDTH } from "../src/background/drawing/canvas.js";
import {
  getFootY,
  getGroupsOut,
  getWalkClock,
  getWalkerX,
} from "../src/background/life/walkers.js";
import { WORLD_SPACING } from "../src/background/world/layout.js";

// The world x of a season (0 to WIDTH), its join (to WORLD_SPACING) and the next season. Like
// world-view.js, the season and the join draw the season's walker at x, and the join and the next season
// draw the next season's walker one season and one join further, at x + WORLD_SPACING.
const NEXT_SEASON_END = WORLD_SPACING + WIDTH;
const LARGEST_STEP = 2;

// canSit and nextCanSit: if the season and the next season have a bench the couple can sit on.
function getDrawnXs(groupIndex, gap, time, canSit, nextCanSit) {
  const x = getWalkerX(groupIndex, gap, time, canSit);
  const nextX = getWalkerX(groupIndex, gap, time, nextCanSit) + WORLD_SPACING;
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
    // Only the couple (group 3) walks another way where there is a bench, so only it needs each mix.
    const allBenchMixes = [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ];
    for (const { groupIndex, gap } of WALKERS) {
      const benchMixes = groupIndex === 3 ? allBenchMixes : [[true, true]];
      for (const [canSit, nextCanSit] of benchMixes) {
        // 1000 seconds is more than one round of the slowest group.
        for (let time = 0; time < 1000; time += timeStep) {
          const before = getDrawnXs(groupIndex, gap, time, canSit, nextCanSit);
          const after = getDrawnXs(groupIndex, gap, time + timeStep, canSit, nextCanSit);
          expect(
            isEachNearOrAtFarEnd(after, before),
            `group ${groupIndex} pops up at ${time.toFixed(2)} s`,
          ).toBe(true);
          expect(
            isEachNearOrAtFarEnd(before, after),
            `group ${groupIndex} vanishes at ${time.toFixed(2)} s`,
          ).toBe(true);
        }
      }
    }
  });
});

// The older couple (group 3) stops in the middle of each scene: on the bench where there is one.
describe("the couple's stop", () => {
  const benchMiddleLeft = 159.5;

  it("stands still at the stop for 20 seconds, then walks on to the left", () => {
    const stopX = getWalkerX(3, 0, 10, true);
    expect(stopX).toBeCloseTo(benchMiddleLeft);
    expect(getWalkerX(3, 0, 25, true)).toBeCloseTo(benchMiddleLeft);
    expect(getWalkClock(3, 15, true).isStopped).toBe(true);
    expect(getWalkClock(3, 30, true).isStopped).toBe(false);
    expect(getWalkerX(3, 0, 30, true)).toBeLessThan(benchMiddleLeft);
  });

  it("stops now and then, for 10 to 30 seconds, and never jumps", () => {
    const stops = [];
    let stoppedSeconds = 0;
    let lastX = getWalkerX(3, 0, 0, true);
    let walkPasts = 0;
    for (let time = 0.1; time < 2000; time += 0.1) {
      const x = getWalkerX(3, 0, time, true);
      // A step of 0.1 s moves the couple a fraction of a step, also where the loop wraps around.
      const moved = Math.min(Math.abs(x - lastX), 480 - Math.abs(x - lastX));
      expect(moved).toBeLessThan(1);
      lastX = x;
      if (getWalkClock(3, time, true).isStopped) {
        stoppedSeconds += 0.1;
      } else if (stoppedSeconds > 0) {
        stops.push(stoppedSeconds);
        stoppedSeconds = 0;
      }
      // At the stop, with no stop a second before or after: a walk past.
      const isNearStop = Math.abs(x - benchMiddleLeft) < 0.5;
      if (
        isNearStop &&
        !getWalkClock(3, time - 1, true).isStopped &&
        !getWalkClock(3, time + 1, true).isStopped
      ) {
        walkPasts++;
      }
    }
    expect(stops.length).toBeGreaterThan(5);
    for (const seconds of stops) {
      expect(seconds).toBeGreaterThan(9.9);
      expect(seconds).toBeLessThan(30.1);
    }
    // Some rounds the couple walks past the bench without a stop.
    expect(walkPasts).toBeGreaterThan(0);
  });

  it("never stops where there is no bench, and is at the same spot in the joins", () => {
    let lastX = getWalkerX(3, 0, 0, false);
    for (let time = 0.1; time < 2000; time += 0.1) {
      expect(getWalkClock(3, time, false).isStopped).toBe(false);
      // Slow or not, it moves: at least a fifth of a step each 0.1 s, also where the loop wraps around.
      const x = getWalkerX(3, 0, time, false);
      const moved = Math.min(Math.abs(x - lastX), 480 - Math.abs(x - lastX));
      expect(moved).toBeGreaterThan(0.2);
      lastX = x;
      for (const gap of [0, 0.8]) {
        const atBench = getWalkerX(3, gap, time, true);
        // Outside the scene, from x 0 to 320, the walker is in a join.
        if (atBench < 0 || atBench > 320) {
          expect(getWalkerX(3, gap, time, false)).toBeCloseTo(atBench);
        }
      }
    }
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

describe("getGroupsOut", () => {
  afterEach(() => {
    history.replaceState(null, "", "/");
  });
  it("lets all 4 groups walk by day", () => {
    expect(getGroupsOut(12)).toHaveLength(4);
    expect(getGroupsOut(19.9)).toHaveLength(4);
  });

  it("thins the park out one group an hour in the evening", () => {
    expect(getGroupsOut(20.5)).toHaveLength(3);
    expect(getGroupsOut(21.5)).toHaveLength(2);
    expect(getGroupsOut(22.5)).toHaveLength(1);
  });

  it("fills the park one group an hour in the early morning", () => {
    expect(getGroupsOut(5.5)).toHaveLength(1);
    expect(getGroupsOut(6.5)).toHaveLength(2);
    expect(getGroupsOut(7.5)).toHaveLength(3);
    expect(getGroupsOut(8)).toHaveLength(4);
  });

  it("sends the kid home first, and keeps the dog walkers out longest", () => {
    expect(getGroupsOut(20.5)).not.toContain(2);
    expect(getGroupsOut(22.5)).toEqual([0]);
  });

  it("lets no one walk late at night", () => {
    expect(getGroupsOut(2)).toEqual([]);
    expect(getGroupsOut(23.5)).toEqual([]);
  });

  it("sends fewer people out in the rain", () => {
    history.replaceState(null, "", "/?weather=rain");
    expect(getGroupsOut(12)).toHaveLength(2);
  });
});
