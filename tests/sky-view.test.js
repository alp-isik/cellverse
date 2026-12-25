import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getHomeDistance } from "../src/globe/globe.js";
import { getSkyView } from "../src/globe/sky/sky-view.js";
import { toSpherePoint } from "../src/globe/sphere.js";

const VIEW_DEGREES = 30;

// Where a direction of the sky shows in the window, in pixels from its middle, with three.js as the judge.
function findInWindow(point, { width, height, lift }, view) {
  const camera = new PerspectiveCamera(VIEW_DEGREES, width / height, 0.01, 100);
  camera.setViewOffset(width, height, 0, lift, width, height);
  camera.position.set(...toSpherePoint(view.latitude, view.longitude)).setLength(view.distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const far = new Vector3(...toSpherePoint(point.latitude, point.longitude)).multiplyScalar(40);
  const seen = far.add(camera.position).project(camera);
  const edge = new Vector3(0, 0, 0).project(camera);
  return {
    x: (seen.x * width) / 2,
    y: (seen.y * height) / 2,
    earthY: (edge.y * height) / 2,
    isAhead: seen.z < 1,
  };
}

describe("getSkyView", () => {
  const windows = [
    { width: 1440, height: 900, lift: 0 },
    { width: 390, height: 844, lift: 59 },
    { width: 844, height: 390, lift: 0 },
    { width: 700, height: 800, lift: 78 },
  ];
  const points = [
    { latitude: -23.4, longitude: -101 },
    { latitude: 28.5, longitude: 179 },
    { latitude: 0, longitude: 0 },
  ];
  for (const size of windows) {
    for (const point of points) {
      it(`shows ${point.latitude}, ${point.longitude} beside the Earth in ${size.width} x ${size.height}`, () => {
        const distance = getHomeDistance(size.width, size.height);
        const view = getSkyView(point, size, VIEW_DEGREES, distance);
        const { x, y, earthY, isAhead } = findInWindow(point, size, view);
        // As wide as the sun and the moon show.
        const half = (0.8 / VIEW_DEGREES) * size.height;
        const depth = size.height / 2 / Math.tan((15 * Math.PI) / 180);
        const earth = depth * Math.tan(Math.asin(1 / distance));
        expect(isAhead).toBe(true);
        expect(Math.hypot(x, y - earthY)).toBeGreaterThan(earth + half);
        expect(x).toBeGreaterThan(0);
        expect(x + half).toBeLessThan(size.width / 2);
        expect(y + half).toBeLessThan(size.height / 2);
      });
    }
  }
});
