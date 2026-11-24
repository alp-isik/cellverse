// The details of a season (like flowers), moved into a strip of a join.

import { describe, expect, it } from "vitest";
import { getPointsInStrip } from "../src/background/drawing/landscape.js";

describe("getPointsInStrip", () => {
  it("moves the points into the strip, and keeps only those below the ground edge", () => {
    const points = [
      { x: 5, y: 170 },
      { x: 200, y: 170 },
      { x: 10, y: 100 },
    ];
    const groundTopY = () => 140;
    // The strip is 160 wide, so the point at x 200 does not fit. The point at y 100 is on the water.
    expect(getPointsInStrip(points, 320, 480, groundTopY)).toEqual([{ x: 325, y: 170 }]);
  });
});
