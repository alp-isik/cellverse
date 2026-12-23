// Where the names of the cities stand on the globe: beside their point, inside the ball, and off the other points.

import { describe, expect, it } from "vitest";
import { getNameBox, isNameLeft, isOverlap } from "../src/ui/globe-names.js";

const BALL = { x: 500, y: 400, radius: 300 };

describe("the side of a name", () => {
  it("is the right one when there is room", () => {
    const spot = { x: 500, y: 300 };
    expect(isNameLeft({ spot, name: "Oslo", isLeft: false }, [spot], BALL)).toBe(false);
  });

  it("is the one inside the ball, near its edge", () => {
    const east = { x: 780, y: 400 };
    const west = { x: 220, y: 400 };
    expect(isNameLeft({ spot: east, name: "Tokyo", isLeft: false }, [east], BALL)).toBe(true);
    expect(isNameLeft({ spot: west, name: "Lima", isLeft: true }, [west], BALL)).toBe(false);
  });

  it("is the one that covers no other city", () => {
    const london = { x: 460, y: 240 };
    const berlin = { x: 515, y: 237 };
    const points = [london, berlin];
    expect(isNameLeft({ spot: london, name: "London", isLeft: false }, points, BALL)).toBe(true);
  });

  it("leaves room for the name of a city that is very near, as London and Paris on a phone", () => {
    const london = { x: 190, y: 340 };
    const paris = { x: 195, y: 348 };
    const [phone, points] = [{ x: 195, y: 422, radius: 170 }, [london, paris]];
    const getBox = (spot, name) =>
      getNameBox(spot, name, isNameLeft({ spot, name, isLeft: false }, points, phone));
    expect(isOverlap(getBox(london, "London"), getBox(paris, "Paris"))).toBe(false);
  });

  it("stays when both sides are as good, so it does not jump while the globe turns", () => {
    const spot = { x: 505, y: 300 };
    expect(isNameLeft({ spot, name: "Oslo", isLeft: true }, [spot], BALL)).toBe(true);
    expect(isNameLeft({ spot, name: "Oslo", isLeft: false }, [spot], BALL)).toBe(false);
  });
});

describe("the boxes of 2 names", () => {
  it("overlap when the cities are close, on the same side", () => {
    const paris = getNameBox({ x: 470, y: 257 }, "Paris", false);
    expect(isOverlap(paris, getNameBox({ x: 460, y: 245 }, "London", false))).toBe(true);
    expect(isOverlap(paris, getNameBox({ x: 460, y: 245 }, "London", true))).toBe(false);
  });
});
