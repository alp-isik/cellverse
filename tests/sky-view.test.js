import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getSeat } from "../src/globe/seat.js";
import { getSkyView } from "../src/globe/sky/sky-view.js";
import { toSpherePoint } from "../src/globe/sphere.js";

const VIEW_DEGREES = 30;

// Where a direction of the sky shows in the window, in pixels from the middle of the Earth, with three.js as the judge.
function findFromEarth(point, { width, height, seat }, view) {
  const camera = new PerspectiveCamera(VIEW_DEGREES, width / height, 0.01, 100);
  camera.setViewOffset(width, height, width / 2 - seat.x, height / 2 - seat.y, width, height);
  camera.position.set(...toSpherePoint(view.latitude, view.longitude)).setLength(view.distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const far = new Vector3(...toSpherePoint(point.latitude, point.longitude)).multiplyScalar(40);
  const seen = far.add(camera.position).project(camera);
  const earth = new Vector3(0, 0, 0).project(camera);
  return {
    right: ((seen.x - earth.x) * width) / 2,
    up: ((seen.y - earth.y) * height) / 2,
    isAhead: seen.z < 1,
  };
}

describe("getSkyView", () => {
  const windows = [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 700, height: 800 },
    // Something covers a part of the window.
    { width: 1440, height: 900, cover: { right: 432, bottom: 0 } },
    { width: 390, height: 844, cover: { right: 0, bottom: 456 } },
  ];
  const points = [
    { latitude: -23.4, longitude: -101 },
    { latitude: 28.5, longitude: 179 },
    { latitude: 0, longitude: 0 },
  ];
  for (const { width, height, cover } of windows) {
    for (const point of points) {
      const room = cover === undefined ? "" : ", with a part of it covered";
      it(`shows ${point.latitude}, ${point.longitude} beside the Earth in ${width} x ${height}${room}`, () => {
        const seat = getSeat(width, height, cover);
        const size = { width, height, seat };
        const { distance } = seat;
        const { right, up, isAhead } = findFromEarth(
          point,
          size,
          getSkyView(point, size, distance),
        );
        // As wide as the sun and the moon show.
        const half = (0.8 / VIEW_DEGREES) * height;
        const depth = height / 2 / Math.tan((15 * Math.PI) / 180);
        const earth = depth * Math.tan(Math.asin(1 / distance));
        expect(isAhead).toBe(true);
        expect(Math.hypot(right, up)).toBeGreaterThan(earth + half);
        expect(right).toBeGreaterThan(0);
        expect(seat.x + right + half).toBeLessThan(width - (cover?.right ?? 0));
        expect(seat.y - up - half).toBeGreaterThan(0);
      });
    }
  }
});
