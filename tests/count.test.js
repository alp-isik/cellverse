// The line that says how many cameras stand on the globe.
import { expect, test } from "vitest";
import { describeCount } from "../src/cameras/count.js";

const PLACES = [
  { zone: "Europe/Helsinki", country: "FI" },
  { zone: "Europe/Oslo", country: "NO" },
  { zone: "Arctic/Longyearbyen", country: "SJ" },
  { zone: "America/Denver", country: "US" },
  { zone: "America/Denver", country: "MX" },
];
const inZones = (...zones) => zones.map((zone) => ({ zone }));

test("it counts each country one time, and Svalbard is Norway", () => {
  const cameras = inZones(
    "Europe/Helsinki",
    "Europe/Helsinki",
    "America/Denver",
    "Europe/Oslo",
    "Arctic/Longyearbyen",
  );
  expect(describeCount(cameras, PLACES)).toBe("5 live cameras in 3 countries");
});

test("a camera at the South Pole counts, but in no country", () => {
  const cameras = inZones("Europe/Oslo", "Europe/Helsinki", "Antarctica/McMurdo");
  expect(describeCount(cameras, PLACES)).toBe("3 live cameras in 2 countries");
});
