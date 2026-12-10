// The butterflies land on a flower near their path, rest there for a while, then fly on.

import { describe, expect, it } from "vitest";
import { getButterflySpot, getRestFlower } from "../src/background/life/insects.js";

const flight = { middleX: 160, width: 70, middleY: 157, speed: 0.35, start: 0 };

describe("getRestFlower", () => {
  it("picks the flower nearest the middle of the path", () => {
    const flowers = [
      { x: 180, y: 160 },
      { x: 150, y: 162 },
    ];
    expect(getRestFlower(flight, flowers)).toEqual({ x: 150, y: 162 });
  });

  it("skips flowers far from the path or down by the walk path", () => {
    const flowers = [
      { x: 200, y: 160 },
      { x: 158, y: 176 },
    ];
    expect(getRestFlower(flight, flowers)).toBe(null);
  });
});

describe("getButterflySpot", () => {
  const flower = { x: 150, y: 162 };

  it("rests on the flower from second 10 to 14 of each 16-second round", () => {
    expect(getButterflySpot(flight, 12, flower)).toEqual({ x: 150, y: 162, isResting: true });
    expect(getButterflySpot(flight, 16 + 10.5, flower)).toEqual({
      x: 150,
      y: 162,
      isResting: true,
    });
  });

  it("flies the rest of the round", () => {
    expect(getButterflySpot(flight, 3, flower).isResting).toBe(false);
    expect(getButterflySpot(flight, 9.5, flower).isResting).toBe(false);
    expect(getButterflySpot(flight, 15.5, flower).isResting).toBe(false);
  });

  it("never rests without a flower", () => {
    expect(getButterflySpot(flight, 12, null).isResting).toBe(false);
  });
});
