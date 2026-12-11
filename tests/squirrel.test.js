import { describe, expect, it } from "vitest";
import { getSquirrelPose } from "../src/background/life/land-animals.js";

// The loop, from the timings in land-animals.js: run right 2.5 s, climb up 1.5 s, cling 2 s, climb
// down 1.5 s, run back 2.5 s, sit 4 s. It runs from x 66 to 96, on the ground at 171, and climbs
// 7 steps up the trunk of the small birch at x 98.
describe("the squirrel's loop", () => {
  it("runs right along the hill first", () => {
    const pose = getSquirrelPose(1.25);
    expect(pose.x).toBe(81);
    expect(pose.bottomY).toBe(171);
  });

  it("clings to the middle of the birch trunk, head up", () => {
    const pose = getSquirrelPose(4.8);
    expect(pose.x).toBe(97);
    expect(pose.bottomY).toBe(164);
    // Upright: 8 fine pixels tall and 4 wide, the eye (d) in the upper half.
    expect(pose.rows).toHaveLength(8);
    expect(pose.rows.findIndex((row) => row.includes("d"))).toBeLessThan(4);
  });

  it("climbs down head first", () => {
    const pose = getSquirrelPose(7.1);
    expect(pose.bottomY).toBeGreaterThan(164);
    expect(pose.bottomY).toBeLessThan(171);
    expect(pose.rows.findIndex((row) => row.includes("d"))).toBeGreaterThanOrEqual(4);
  });

  it("sits at the start of its way at the end of the loop", () => {
    const pose = getSquirrelPose(13);
    expect(pose.x).toBe(66);
    expect(pose.bottomY).toBe(171);
  });
});
