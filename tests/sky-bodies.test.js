// What stands around the globe: the sun, the moon and the stars.

import { describe, expect, it } from "vitest";
import { getDirection, getMoonPoint, getStarTurn } from "../src/world/globe/sky-bodies.js";
import { projectToScreen } from "../src/world/globe/globe-math.js";

const VIEW = { centerLatitude: 25, centerLongitude: 10, radius: 100, centerX: 320, centerY: 180 };

describe("getDirection", () => {
  it("points to the same spot of the ball as the dots of the cities", () => {
    for (const [latitude, longitude] of [
      [59.9, 10.7],
      [-33.9, 151.2],
      [40.7, -74],
    ]) {
      const [x, y, z] = getDirection(latitude, longitude, VIEW);
      const spot = projectToScreen(latitude, longitude, VIEW);
      expect(VIEW.centerX + VIEW.radius * x).toBeCloseTo(spot.x, 6);
      expect(VIEW.centerY - VIEW.radius * y).toBeCloseTo(spot.y, 6);
      expect(z > 0).toBe(spot.isFront);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6);
    }
  });
});

describe("getMoonPoint", () => {
  const sun = { latitude: 23.4, longitude: 30 };
  const JUNE = 171;

  it("puts a new moon next to the sun and a full moon opposite it", () => {
    expect(getMoonPoint(sun, 0, JUNE).longitude).toBeCloseTo(30, 0);
    const full = getMoonPoint(sun, 0.5, JUNE);
    expect(full.longitude).toBeCloseTo(-150, 0);
    // A full moon of June runs low in the north, like the sun of December.
    expect(full.latitude).toBeLessThan(-22);
  });

  it("lets a growing moon stand east of the sun", () => {
    const { longitude } = getMoonPoint(sun, 0.25, JUNE);
    expect(longitude).toBeGreaterThan(100);
    expect(longitude).toBeLessThan(140);
  });
});

describe("getStarTurn", () => {
  it("turns the stars once a day with the sun, and once a year against it", () => {
    const turn = (longitude, day) => getStarTurn({ longitude }, day);
    expect(turn(-15, 100) - turn(0, 100)).toBeCloseTo(Math.PI / 12, 6);
    const halfYear = Math.abs(turn(0, 262.2) - turn(0, 79.6));
    expect(halfYear).toBeCloseTo(Math.PI, 1);
  });
});
