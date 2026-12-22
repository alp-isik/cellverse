// The zoom of the globe: the land under the pointer stays there, the limits, and the stop before the way down into a city.
// The expected places come from projectToScreen, which has its own tests with worked examples (globe-math.test.js).

import { beforeEach, describe, expect, it } from "vitest";
import {
  getDragTurn,
  getZoomTurn,
  projectToScreen,
  unprojectFromCenter,
} from "../src/world/globe/globe-math.js";
import {
  addZoom,
  endZoomGlide,
  getZoom,
  isZoomAtMost,
  isZoomGliding,
  resetZoom,
  stepZoom,
  stopZoom,
} from "../src/world/globe/globe-zoom.js";
import { addDescentPush, forgetDescentPush } from "../src/ui/globe-descent.js";

const VIEW = { centerLatitude: 25, centerLongitude: 10, radius: 150, centerX: 320, centerY: 180 };

function getLandAt({ x, y }, view) {
  const point = unprojectFromCenter(x, y, view);
  return { latitude: point.latitude, longitude: point.longitude + view.centerLongitude };
}

function turnView(view, turn) {
  return {
    ...view,
    centerLatitude: view.centerLatitude + turn.north,
    centerLongitude: view.centerLongitude + turn.east,
  };
}

function expectAt(land, { x, y }, view) {
  const spot = projectToScreen(land.latitude, land.longitude, view);
  expect(spot.isFront).toBe(true);
  expect(spot.x).toBeCloseTo(x, 3);
  expect(spot.y).toBeCloseTo(y, 3);
}

const POINTERS = [
  { x: 320, y: 180 },
  { x: 380, y: 120 },
  { x: 250, y: 230 },
  { x: 330, y: 60 },
  { x: 440, y: 190 },
];

describe("a zoom at a point", () => {
  it("keeps the land under the pointer on the way in, in many small steps", () => {
    for (const pointer of POINTERS) {
      const land = getLandAt(pointer, VIEW);
      let view = VIEW;
      for (let step = 1; step <= 40; step++) {
        const radius = VIEW.radius * 2 ** (step / 20);
        view = { ...turnView(view, getZoomTurn(pointer, view, radius)), radius };
        expectAt(land, pointer, view);
      }
    }
  });

  it("comes back to the same view on the way out", () => {
    const pointer = { x: 350, y: 130 };
    const near = { ...turnView(VIEW, getZoomTurn(pointer, VIEW, 600)), radius: 600 };
    const back = turnView(near, getZoomTurn(pointer, near, 150));
    expect(back.centerLatitude).toBeCloseTo(VIEW.centerLatitude, 3);
    expect(back.centerLongitude).toBeCloseTo(VIEW.centerLongitude, 3);
  });

  it("does not turn when the pointer is beside the ball", () => {
    expect(getZoomTurn({ x: 600, y: 180 }, VIEW, 200)).toEqual({ east: 0, north: 0 });
    // On the way out, the ball gets smaller than the distance of the pointer.
    const near = { ...VIEW, radius: 600 };
    expect(getZoomTurn({ x: 600, y: 180 }, near, 150)).toEqual({ east: 0, north: 0 });
  });
});

describe("a drag", () => {
  it("keeps the land under the pointer, from far and from near", () => {
    for (const radius of [150, 600]) {
      const view = { ...VIEW, radius };
      const from = { x: 340, y: 160 };
      const to = { x: 352, y: 171 };
      expectAt(getLandAt(from, view), to, turnView(view, getDragTurn(from, to, view)));
    }
  });

  it("turns the globe less when it is near", () => {
    const [from, to] = [VIEW, VIEW].map(({ centerX: x, centerY: y }, i) => ({ x: x + 15 * i, y }));
    const far = getDragTurn(from, to, VIEW).east;
    const near = getDragTurn(from, to, { ...VIEW, radius: 600 }).east;
    expect(far / near).toBeCloseTo(4, 1);
  });

  it("turns at an even speed beside the ball, and never races near a pole", () => {
    // 15 pixels on a radius of 150: a tenth of a radian, 5.73 degrees.
    const beside = getDragTurn({ x: 500, y: 180 }, { x: 515, y: 180 }, VIEW);
    expect(beside.east).toBeCloseTo(-5.73, 2);
    expect(beside.north).toBeCloseTo(0);

    const pole = { ...VIEW, centerLatitude: 90 };
    const { east, north } = getDragTurn({ x: 319, y: 180 }, { x: 321, y: 180 }, pole);
    // 2 pixels are 0.76 degrees at an even speed, and it may be 4 times as fast.
    expect(Math.hypot(east, north)).toBeLessThan(3.1);
  });
});

describe("the zoom", () => {
  beforeEach(resetZoom);

  it("glides to its goal and stops there", () => {
    addZoom(1, 4);
    stepZoom(0.05);
    expect(getZoom()).toBeGreaterThan(1);
    expect(getZoom()).toBeLessThan(2);
    for (let i = 0; i < 60; i++) {
      stepZoom(1 / 60);
    }
    expect(getZoom()).toBe(2);
    expect(isZoomGliding()).toBe(false);
  });

  it("stays between the whole Earth and the nearest", () => {
    addZoom(-3, 4);
    endZoomGlide();
    expect(getZoom()).toBe(1);
    addZoom(50, 4);
    endZoomGlide();
    expect(getZoom()).toBe(4);
    expect(isZoomAtMost()).toBe(true);
    // The scroll past the end does not count: a small one back works at once.
    addZoom(-1, 4);
    endZoomGlide();
    expect(getZoom()).toBe(2);
  });

  it("stands still where it is after a press", () => {
    addZoom(1, 4);
    stepZoom(0.05);
    const zoom = getZoom();
    stopZoom();
    stepZoom(1);
    expect(getZoom()).toBe(zoom);
  });
});

describe("the way down into a city", () => {
  beforeEach(() => {
    resetZoom();
    forgetDescentPush();
  });

  function goToTheNearest() {
    addZoom(2, 4);
    endZoomGlide();
  }

  it("needs a rest at the nearest, and then 2 clicks of the wheel", () => {
    goToTheNearest();
    expect(addDescentPush(0.3, 10_000)).toBe(false);
    expect(addDescentPush(0.3, 10_400)).toBe(true);
  });

  it("does not come from one long scroll", () => {
    addDescentPush(0.3, 20_000);
    goToTheNearest();
    for (let ms = 20_016; ms < 23_000; ms += 16) {
      expect(addDescentPush(0.1, ms)).toBe(false);
    }
  });

  it("does not come before the nearest, and a scroll back forgets the push", () => {
    expect(addDescentPush(5, 30_000)).toBe(false);
    goToTheNearest();
    expect(addDescentPush(0.3, 31_000)).toBe(false);
    expect(addDescentPush(-0.1, 31_100)).toBe(false);
    expect(addDescentPush(0.3, 31_200)).toBe(false);
    expect(addDescentPush(0.3, 31_300)).toBe(false);
  });
});
