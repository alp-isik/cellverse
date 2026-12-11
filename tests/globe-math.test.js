// The Globe view: points of the Earth on the screen and back, and the sun point.

import { describe, expect, it } from "vitest";
import {
  getSunPoint,
  getSunShare,
  makeViewTable,
  projectToScreen,
  unprojectFromCenter,
  wrapLongitude,
} from "../src/background/globe/globe-math.js";

// A disc of radius 100 in the middle of a 640 x 360 canvas, facing 20 N 10 E.
const VIEW = { centerLatitude: 20, centerLongitude: 10, radius: 100, centerX: 320, centerY: 180 };

describe("wrapLongitude", () => {
  it("keeps a longitude from -180 up to 180", () => {
    expect(wrapLongitude(190)).toBe(-170);
    expect(wrapLongitude(-190)).toBe(170);
    expect(wrapLongitude(540)).toBe(-180);
    expect(wrapLongitude(45)).toBe(45);
  });
});

describe("getSunPoint", () => {
  it("puts the sun over the place at its solar noon", () => {
    const sun = getSunPoint(10.75, 12.2, 12.2, -20);
    expect(sun.latitude).toBe(-20);
    expect(sun.longitude).toBeCloseTo(10.75);
  });

  it("moves the sun 15 degrees west each hour", () => {
    // 6 hours after noon in Oslo, the sun is over 79.25 W (the Earth turned a quarter).
    expect(getSunPoint(10.75, 18, 12, 0).longitude).toBeCloseTo(-79.25);
    // 12 hours later it is over the other side of the Earth.
    expect(getSunPoint(0, 0, 12, 0).longitude).toBeCloseTo(-180);
  });
});

describe("getSunShare", () => {
  const sun = { latitude: 10, longitude: 30 };

  it("is 1 under the sun, -1 on the other side, 0 a quarter turn away", () => {
    expect(getSunShare(10, 30, sun)).toBeCloseTo(1);
    expect(getSunShare(-10, -150, sun)).toBeCloseTo(-1);
    expect(getSunShare(0, 120, { latitude: 0, longitude: 30 })).toBeCloseTo(0);
  });

  it("gives the north pole the sun of a northern summer, and the south pole night", () => {
    expect(getSunShare(90, 0, { latitude: 23.44, longitude: 0 })).toBeGreaterThan(0);
    expect(getSunShare(-90, 0, { latitude: 23.44, longitude: 0 })).toBeLessThan(0);
  });
});

describe("projectToScreen", () => {
  it("puts the middle of the view in the middle of the disc", () => {
    const spot = projectToScreen(20, 10, VIEW);
    expect(spot.x).toBeCloseTo(320);
    expect(spot.y).toBeCloseTo(180);
    expect(spot.isFront).toBe(true);
  });

  it("puts a point to the north above the middle, and one to the east on the right", () => {
    expect(projectToScreen(50, 10, VIEW).y).toBeLessThan(180);
    expect(projectToScreen(20, 40, VIEW).x).toBeGreaterThan(320);
  });

  it("hides the far side of the Earth", () => {
    expect(projectToScreen(-20, -170, VIEW).isFront).toBe(false);
  });

  it("puts a point 90 degrees away on the edge of the disc", () => {
    const spot = projectToScreen(0, 100, { ...VIEW, centerLatitude: 0 });
    expect(spot.x).toBeCloseTo(420);
    expect(spot.y).toBeCloseTo(180);
  });
});

describe("unprojectFromCenter", () => {
  it("finds the point under a pixel again", () => {
    for (const [latitude, longitude] of [
      [59.91, 10.75],
      [-33.87, 40],
      [0, -30],
    ]) {
      const spot = projectToScreen(latitude, longitude, VIEW);
      const point = unprojectFromCenter(spot.x, spot.y, VIEW);
      expect(point.latitude).toBeCloseTo(latitude);
      // Counted from the middle of the view.
      expect(point.longitude + VIEW.centerLongitude).toBeCloseTo(longitude);
    }
  });

  it("gives null off the disc", () => {
    expect(unprojectFromCenter(0, 0, VIEW)).toBeNull();
  });
});

describe("makeViewTable", () => {
  it("has one entry per pixel of the disc, about pi r squared", () => {
    const table = makeViewTable(VIEW, 640, 360);
    expect(table.pixels.length).toBeGreaterThan(Math.PI * 99 * 99);
    expect(table.pixels.length).toBeLessThan(Math.PI * 101 * 101);
  });

  it("leaves out the pixels outside the canvas", () => {
    const table = makeViewTable({ ...VIEW, centerY: 0 }, 640, 360);
    expect(Math.min(...table.pixels)).toBeGreaterThanOrEqual(0);
    // About half the disc is on the canvas.
    expect(table.pixels.length).toBeLessThan((Math.PI * 101 * 101) / 2 + 400);
  });
});
