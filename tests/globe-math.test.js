// @vitest-environment jsdom
// The Globe view: points of the Earth on the screen and back, the sun point, and the turn of the view
// with the page time.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getSunPoint,
  getSunShare,
  getViewLatitude,
  getViewLongitude,
  makeViewTable,
  projectToScreen,
  unprojectFromCenter,
  wrapLongitude,
} from "../src/world/globe/globe-math.js";
import {
  getCurrentHour,
  getPageTime,
  resetPageTime,
  setPageSpeed,
  setPageTime,
} from "../src/core/time.js";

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

describe("getViewLatitude", () => {
  it("shows a place in the north 35 degrees above the middle, so the view reaches down to the equator", () => {
    expect(getViewLatitude(59.91)).toBeCloseTo(24.91);
    expect(getViewLatitude(51.51)).toBeCloseTo(16.51);
    expect(getViewLatitude(69.65)).toBeCloseTo(34.65);
  });

  it("keeps the ice of the south at the edge, and the place in the inner part of the ball", () => {
    const SOUTH = {
      nairobi: -1.28,
      singapore: 1.29,
      capeTown: -33.9,
      sydney: -33.87,
      ushuaia: -54.8,
    };
    for (const [name, latitude] of Object.entries(SOUTH)) {
      const center = getViewLatitude(latitude);
      const view = { ...VIEW, centerLatitude: center };
      // The coast of Antarctica starts at about 66 degrees south.
      const ice = projectToScreen(-66, VIEW.centerLongitude, view);
      const spot = projectToScreen(latitude, VIEW.centerLongitude, view);
      expect((ice.y - VIEW.centerY) / VIEW.radius, name).toBeGreaterThan(0.6);
      expect(Math.abs(spot.y - VIEW.centerY) / VIEW.radius, name).toBeLessThan(0.6);
    }
  });

  it("changes slowly from the north to the south, so 2 near places have about the same view", () => {
    for (let latitude = -89; latitude < 90; latitude += 1) {
      const step = getViewLatitude(latitude) - getViewLatitude(latitude - 1);
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step).toBeLessThanOrEqual(1);
    }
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

// The camera stays still against the sun, so the Earth turns under it with the page time.
describe("getViewLongitude", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetPageTime();
  });

  // The view of a camera that looks at the sun point (degreesFromSun 0), for Oslo at an hour, with
  // the solar noon at 12:00 and the sun over the equator.
  function getViewAt(hour) {
    const sunPoint = getSunPoint(10.75, hour, 12, 0);
    return { centerLatitude: 0, centerLongitude: getViewLongitude(sunPoint, 0), radius: 100 };
  }

  it("turns the view 15 degrees west each hour, and a full turn each day", () => {
    expect(getViewAt(12).centerLongitude).toBeCloseTo(10.75);
    expect(getViewAt(13).centerLongitude).toBeCloseTo(-4.25);
    expect(getViewAt(18).centerLongitude).toBeCloseTo(-79.25);
    expect(getViewAt(36).centerLongitude).toBeCloseTo(10.75);
  });

  it("keeps a drag on top of the turn", () => {
    expect(getViewLongitude({ latitude: 0, longitude: -4.25 }, 30)).toBeCloseTo(25.75);
    expect(getViewLongitude({ latitude: 0, longitude: 170 }, 30)).toBeCloseTo(-160);
  });

  it("keeps the line between day and night still, and moves the land east", () => {
    const view = { ...getViewAt(13), centerX: 320, centerY: 180 };
    const sun = getSunPoint(10.75, 13, 12, 0);
    // The sun point stays in the middle, so the line between day and night stays in place.
    expect(projectToScreen(sun.latitude, sun.longitude, view).x).toBeCloseTo(320);
    // An hour after noon, Oslo (59.91 N) is 15 degrees east of the middle, on the right:
    // 320 + 100 * cos(59.91) * sin(15) = 320 + 100 * 0.5014 * 0.2588 = 332.98.
    expect(projectToScreen(59.91, 10.75, view).x).toBeCloseTo(332.98, 1);
  });

  it("turns once in 24 seconds at the day speed of 1 hour per second", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-21T12:00:00Z"));
    setPageTime(new Date("2026-11-21T12:00:00Z"));
    setPageSpeed(3600);
    const startLongitude = getViewAt(getCurrentHour(getPageTime())).centerLongitude;
    // 6 seconds are 6 hours: a quarter turn, 90 degrees to the west.
    vi.advanceTimersByTime(6000);
    const quarterLongitude = getViewAt(getCurrentHour(getPageTime())).centerLongitude;
    expect(wrapLongitude(quarterLongitude - startLongitude)).toBeCloseTo(-90);
    // 24 seconds are 24 hours: one whole turn, back where it started.
    vi.advanceTimersByTime(18000);
    const turnLongitude = getViewAt(getCurrentHour(getPageTime())).centerLongitude;
    expect(wrapLongitude(turnLongitude - startLongitude)).toBeCloseTo(0);
  });

  it("stands still while the day is paused", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-21T12:00:00Z"));
    setPageTime(new Date("2026-11-21T12:00:00Z"));
    setPageSpeed(0);
    const startLongitude = getViewAt(getCurrentHour(getPageTime())).centerLongitude;
    vi.advanceTimersByTime(60000);
    expect(getViewAt(getCurrentHour(getPageTime())).centerLongitude).toBeCloseTo(startLongitude);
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

  it("has one entry per block of 2 x 2 pixels with a block size of 2, each on even pixels", () => {
    const table = makeViewTable(VIEW, 640, 360, 2);
    expect(table.blockSize).toBe(2);
    expect(table.pixels.length).toBeGreaterThan((Math.PI * 98 * 98) / 4);
    expect(table.pixels.length).toBeLessThan((Math.PI * 102 * 102) / 4);
    for (const pixel of table.pixels) {
      expect((pixel % 640) % 2).toBe(0);
      expect(Math.floor(pixel / 640) % 2).toBe(0);
    }
    // A block covers the whole canvas on a deep zoom, and its last pixel is still on the canvas.
    const deep = makeViewTable({ ...VIEW, radius: 2400, centerY: 181 }, 640, 360, 2);
    expect(deep.pixels.length).toBe(320 * 180);
    expect(Math.max(...deep.pixels) + 640 + 1).toBeLessThan(640 * 360);
  });

  it("gives the sine and cosine of the latitude of each point", () => {
    const table = makeViewTable(VIEW, 640, 360);
    const middle = table.pixels.indexOf(180 * 640 + 320);
    expect(table.latitudeSines[middle]).toBeCloseTo(
      Math.sin((table.latitudes[middle] * Math.PI) / 180),
    );
    expect(table.latitudeCosines[middle]).toBeCloseTo(
      Math.cos((table.latitudes[middle] * Math.PI) / 180),
    );
  });

  it("leaves out the pixels outside the canvas", () => {
    const table = makeViewTable({ ...VIEW, centerY: 0 }, 640, 360);
    expect(Math.min(...table.pixels)).toBeGreaterThanOrEqual(0);
    // About half the disc is on the canvas.
    expect(table.pixels.length).toBeLessThan((Math.PI * 101 * 101) / 2 + 400);
  });
});
