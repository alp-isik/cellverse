// The city lights of the Globe view, built from Natural Earth by tools/globe/build-city-lights.py:
// known cities are in their real place, with about their real number of people.

import { describe, expect, it } from "vitest";
import { CITY_LIGHTS } from "../src/background/globe/city-lights.js";

// The light nearest to a point, in degrees of latitude and longitude.
function findNearestLight(latitude, longitude) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const light of CITY_LIGHTS) {
    const distance = Math.hypot(light[0] - latitude, light[1] - longitude);
    if (distance < nearestDistance) {
      nearest = light;
      nearestDistance = distance;
    }
  }
  return { light: nearest, distance: nearestDistance };
}

describe("the city lights", () => {
  // The places and the people (the city with its suburbs) are from Wikipedia and the UN World
  // Urbanization Prospects 2018: Tokyo about 37 million, New York about 19 million, Oslo about 1
  // million.
  it.each([
    ["Tokyo", 35.69, 139.69, 30_000, 40_000],
    ["New York", 40.71, -74.01, 15_000, 25_000],
    ["Oslo", 59.91, 10.75, 500, 1_500],
  ])(
    "has %s in its place, with the right number of people",
    (name, latitude, longitude, min, max) => {
      const { light, distance } = findNearestLight(latitude, longitude);
      expect(distance).toBeLessThan(0.3);
      expect(light[2]).toBeGreaterThanOrEqual(min);
      expect(light[2]).toBeLessThanOrEqual(max);
    },
  );

  it("has the big cities of the south too", () => {
    // Sydney (33.87 S, 151.21 E) and Sao Paulo (23.55 S, 46.63 W), each with millions of people.
    expect(findNearestLight(-33.87, 151.21).distance).toBeLessThan(0.3);
    expect(findNearestLight(-23.55, -46.63).light[2]).toBeGreaterThan(10_000);
  });

  it("holds only points on the Earth", () => {
    for (const [latitude, longitude, thousands] of CITY_LIGHTS) {
      expect(Math.abs(latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(longitude)).toBeLessThanOrEqual(180);
      expect(thousands).toBeGreaterThan(0);
    }
  });
});
