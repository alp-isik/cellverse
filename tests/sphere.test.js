// Places on the ball, checked with places and ways that an atlas gives.
import { expect, test } from "vitest";
import { findNearest, toHalfTurn, toPlace, toPoints, toSpherePoint } from "../src/globe/sphere.js";

test("the north pole is up, and 90° east is on the right", () => {
  const round = (point) => point.map((value) => Math.round(value * 1000) / 1000 + 0);
  expect(round(toSpherePoint(90, 0))).toEqual([0, 1, 0]);
  expect(round(toSpherePoint(0, 90))).toEqual([1, 0, 0]);
  expect(round(toSpherePoint(0, 0))).toEqual([0, 0, 1]);
});

test("a point of the ball gives its place back", () => {
  const place = toPlace(toSpherePoint(-33.87, 151.21));
  expect(place.latitude).toBeCloseTo(-33.87);
  expect(place.longitude).toBeCloseTo(151.21);
});

test("degrees go around", () => {
  expect(toHalfTurn(190)).toBe(-170);
  expect(toHalfTurn(-190)).toBe(170);
  expect(toHalfTurn(370)).toBe(10);
});

test("the nearest place is found, also over the date line, with its way in km", () => {
  const cities = [
    { name: "Helsinki", latitude: 60.17, longitude: 24.94 },
    { name: "Suva", latitude: -18.14, longitude: 178.44 },
    { name: "Honolulu", latitude: 21.3, longitude: -157.86 },
  ];
  const points = toPoints(cities);
  expect(findNearest(points, { latitude: -18, longitude: -178 }).index).toBe(1);
  // Oslo to Helsinki by air: 787 km.
  const fromOslo = findNearest(points, { latitude: 59.91, longitude: 10.75 });
  expect(fromOslo.index).toBe(0);
  expect(fromOslo.km).toBeGreaterThan(780);
  expect(fromOslo.km).toBeLessThan(795);
});

test("of two places side by side the nearer one is found, with its way in meters", () => {
  // Along a line to the north, 0.001 degrees are 111 m.
  const north = [60, 60.001, 60.002, 60.003];
  const points = toPoints(north.map((latitude) => ({ latitude, longitude: 10 })));
  north.forEach((latitude, i) => {
    const { index, km } = findNearest(points, { latitude: latitude + 0.0002, longitude: 10 });
    expect(index).toBe(i);
    expect(km).toBeGreaterThan(0.02);
    expect(km).toBeLessThan(0.025);
  });
});

test("when no place counts, none is near", () => {
  const points = toPoints([{ latitude: 60, longitude: 10 }]);
  const { km } = findNearest(points, { latitude: 60, longitude: 10 }, () => false);
  expect(km).toBeGreaterThan(20000);
});
