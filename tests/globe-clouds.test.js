// The clouds of the globe: another sky each day, and no jump from one to the next.

import { describe, expect, it } from "vitest";
import { getCloudTurns } from "../src/world/globe/clouds.js";

describe("the clouds of the globe", () => {
  it("go over into the sky of the next day with no jump at midnight", () => {
    const [, tomorrow, share] = getCloudTurns(new Date("2026-12-22T23:59:59Z"));
    const [today, , start] = getCloudTurns(new Date("2026-12-23T00:00:00Z"));
    expect(share).toBeCloseTo(1, 4);
    expect(start).toBe(0);
    expect(today).toBe(tomorrow);
  });

  it("are turned to another side for each day of a week", () => {
    const turns = [21, 22, 23, 24, 25, 26, 27].map(
      (day) => getCloudTurns(new Date(`2026-12-${day}T12:00:00Z`))[0],
    );
    for (const [i, turn] of turns.entries()) {
      for (const other of turns.slice(i + 1)) {
        const apart = Math.abs(turn - other);
        expect(Math.min(apart, 1 - apart)).toBeGreaterThan(0.05);
      }
    }
  });
});
