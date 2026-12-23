// The boat at the jetty: how it moves, and the colors of its rope.

import { describe, expect, it } from "vitest";
import { getBoatMove, getRopeNumbers } from "../src/painted/lake-engine/life/boat.js";

const SECONDS = Array.from({ length: 1200 }, (_, i) => i / 60);

describe("the boat at the jetty", () => {
  it("rolls and goes up and down softly, and more in a storm", () => {
    const getMost = (wind, name) =>
      Math.max(...SECONDS.map((time) => Math.abs(getBoatMove(time, wind, true)[name])));
    const degree = Math.PI / 180;
    expect(getMost(0.2, "turn")).toBeGreaterThan(0.6 * degree);
    expect(getMost(0.2, "turn")).toBeLessThan(2 * degree);
    expect(getMost(1.5, "turn")).toBeGreaterThan(1.5 * getMost(0.2, "turn"));
    expect(getMost(1.5, "turn")).toBeLessThan(4 * degree);
    expect(getMost(0.2, "y")).toBeLessThan(1);
  });

  it("never jumps from one frame to the next", () => {
    const moves = SECONDS.map((time) => getBoatMove(time, 0.4, true));
    const steps = moves.slice(1).map(({ y }, i) => Math.abs(y - moves[i].y));
    expect(Math.max(...steps)).toBeLessThan(0.05);
  });

  it("lies still in the ice", () => {
    expect(getBoatMove(7, 1, false)).toEqual({ x: 0, y: 0, turn: 0 });
  });

  it("finds the colors of its rope in the painting", () => {
    const palette = [
      [10, 10, 10],
      [110, 88, 50],
      [190, 160, 100],
    ];
    const [light, dark] = getRopeNumbers(palette, 2);
    expect([light, dark]).toEqual([2 * 64 + 3, 2 * 64 + 2]);
  });
});
