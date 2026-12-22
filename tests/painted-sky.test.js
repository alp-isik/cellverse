// The sky view: the town on its horizon, where its sun stands, and the map of its bright stars.

import { describe, expect, it } from "vitest";
import { getSkyDisc, getTownSize } from "../src/painted/sky/scene.js";
import { HORIZON } from "../src/painted/sky/shader.js";
import { STARS, STAR_MAP, makeStarMap } from "../src/painted/sky/stars.js";

describe("the town on the horizon", () => {
  it("is dark where nobody lives, and grows with its people", () => {
    expect(getTownSize(0)).toBe(0);
    const sizes = [500, 20000, 700000, 9000000].map(getTownSize);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(sizes[0]).toBeGreaterThan(0);
    expect(getTownSize(4e7)).toBe(1);
  });
});

describe("the sun of the sky view", () => {
  // The app's sun goes down on row 176, on the right.
  const evening = { light: { x: 580, y: 176 }, isSun: true };

  it("sets on the horizon", () => {
    const [x, y] = getSkyDisc(evening, false, 1);
    expect(x).toBe(580);
    expect(Math.abs(y - HORIZON)).toBeLessThan(5);
  });

  it("sets on the left in the south, where we look to the north", () => {
    expect(getSkyDisc(evening, true, 1)[0]).toBe(60);
  });
});

describe("the map of the bright stars", () => {
  const map = makeStarMap();
  const read = (around, over) => {
    const at = (Math.floor(over + 90) * STAR_MAP.width + Math.floor(around)) * 4;
    return [...map.subarray(at, at + 4)];
  };

  it("keeps every star: no 2 of them share a pixel", () => {
    const places = new Set(
      STARS.map(([around, over]) => `${Math.floor(around)} ${Math.floor(over)}`),
    );
    const drawn = map.filter((value, i) => i % 4 === 2 && value > 0).length;
    // The Seven Sisters stand closer than one degree: 2 of them stand for all.
    expect(drawn).toBe(places.size);
    expect(STARS.length - places.size).toBeLessThanOrEqual(2);
  });

  it("has Sirius as the brightest star, and an orange Betelgeuse", () => {
    const [, , sirius, siriusWarmth] = read(101.29, -16.72);
    const [, , betelgeuse, warmth] = read(88.79, 7.41);
    expect(sirius).toBeGreaterThan(betelgeuse);
    expect(warmth).toBeGreaterThan(siriusWarmth);
    expect(Math.max(...map.filter((_, i) => i % 4 === 2))).toBe(sirius);
  });
});
