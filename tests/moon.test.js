// The moon is checked against saved answers of JPL Horizons (ssd.jpl.nasa.gov/horizons), seen from the middle of the Earth, and
// against a full and a new moon of the almanac.
import { describe, expect, test } from "vitest";
import { getMoonPoint } from "../src/globe/sky/moon.js";
import { toHalfTurn, toSpherePoint } from "../src/globe/sphere.js";
import { getStarTurn, getSunPoint } from "../src/globe/sky/sun.js";

const HORIZONS = [
  { at: "2015-02-10T06:00:00Z", rightAscension: 207.97006, declination: -9.75228, lit: 0.6861 },
  { at: "2024-04-08T18:21:00Z", rightAscension: 17.77376, declination: 7.91645, lit: 0 },
  { at: "2026-06-21T10:30:00Z", rightAscension: 174.0936, declination: 0.43058, lit: 0.4518 },
  { at: "2026-12-25T17:00:00Z", rightAscension: 119.86586, declination: 22.74921, lit: 0.9586 },
];

// How much of the face is lit, from 0 to 1.
function getLitShare(date) {
  const [moon, sun] = [getMoonPoint(date), getSunPoint(date)].map((point) =>
    toSpherePoint(point.latitude, point.longitude),
  );
  return (1 - (moon[0] * sun[0] + moon[1] * sun[1] + moon[2] * sun[2])) / 2;
}

describe("the moon", () => {
  test.each(HORIZONS)("stands where Horizons has it at $at", ({ at, ...known }) => {
    const date = new Date(at);
    const { latitude, longitude } = getMoonPoint(date);
    expect(Math.abs(latitude - known.declination)).toBeLessThan(0.3);
    const rightAscension = longitude + getStarTurn(date);
    expect(Math.abs(toHalfTurn(rightAscension - known.rightAscension))).toBeLessThan(0.4);
  });

  test.each(HORIZONS)("shows the phase that Horizons has at $at", ({ at, lit }) => {
    expect(Math.abs(getLitShare(new Date(at)) - lit)).toBeLessThan(0.01);
  });

  test("is dark at a new moon and bright at a full moon", () => {
    // The eclipses of 2026: the sun on 12 August, the moon on 3 March.
    expect(getLitShare(new Date("2026-08-12T17:37:00Z"))).toBeLessThan(0.001);
    expect(getLitShare(new Date("2026-03-03T11:38:00Z"))).toBeGreaterThan(0.999);
  });
});
