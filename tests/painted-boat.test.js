// The boat at the jetty: how it moves, and how the processor draws it. The graphics card draws it in one piece by itself.

import { describe, expect, it } from "vitest";
import { drawFlatBoat, getBoatMove, getRopeNumbers } from "../src/painted/life/boat.js";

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

  it("stays in one piece without a graphics card", () => {
    // A boat of 6 by 3 pixels, all of them full.
    const boat = { numbers: new Uint16Array(18).fill(7), width: 6, height: 3, left: 10, top: 20 };
    const place = {
      move: { x: 1, y: -1 },
      rope: { from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, sag: 0 },
    };
    for (const time of SECONDS.filter((_, i) => i % 40 === 0)) {
      const rows = new Set();
      const field = { mark() {}, put: (x, y, number) => number === 7 && rows.add(`${x} ${y}`) };
      const move = getBoatMove(time, 0.8, true);
      const more = { place, move, shift: 0, isAfloat: false, layer: 1, rope: [1, 2], unit: 1 };
      drawFlatBoat(field, { ...boat, foot: 30 }, more);
      const lines = [...rows].map((spot) => Number(spot.split(" ")[1]));
      expect(rows.size).toBe(18);
      expect(Math.max(...lines) - Math.min(...lines)).toBe(2);
    }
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
