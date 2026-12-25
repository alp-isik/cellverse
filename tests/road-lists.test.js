// The lists of the plain road cameras of Finland and Iceland: what the app needs of each row.
import { describe, expect, it } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import finland from "../src/cameras/roads/finland.json";
import iceland from "../src/cameras/roads/iceland.json";
import { CAMERAS_OF_ICELAND } from "../src/cameras/world/iceland.js";
import { findNearest, toSpherePoint } from "../src/globe/sphere.js";

const APART_KM = 1.5;
const toSpot = ([, , , latitude, longitude]) => ({ latitude, longitude });
const toPoint = ({ latitude, longitude }) => toSpherePoint(latitude, longitude);

describe.each([
  {
    country: "Finland",
    rows: finland,
    id: /^C\d{7}$/,
    chosen: CAMERAS_OF_FINLAND,
    south: 59.7,
    north: 70.1,
    west: 19.3,
    east: 31.6,
  },
  {
    country: "Iceland",
    rows: iceland,
    id: /^[a-z_-]+_\d$/,
    chosen: CAMERAS_OF_ICELAND,
    south: 63.3,
    north: 66.6,
    west: -24.6,
    east: -13.4,
  },
])("the road cameras of $country", ({ rows, id, chosen, south, north, west, east }) => {
  it("each have an id for the picture, a name, a spot and a place in the country", () => {
    expect(rows.length).toBeGreaterThan(100);
    for (const [row, name, spot, latitude, longitude] of rows) {
      expect(row).toMatch(id);
      expect(name.trim(), row).not.toBe("");
      expect(spot, row).toMatch(/road \d|^looking /);
      expect(spot, row).not.toMatch(/undefined|null/);
      expect(latitude > south && latitude < north, row).toBe(true);
      expect(longitude > west && longitude < east, row).toBe(true);
    }
  });

  it("stand 1.5 km or more from each other and from the chosen cameras", () => {
    const spots = [...chosen, ...rows.map(toSpot)];
    const near = rows.filter((row, index) => {
      const others = spots.toSpliced(chosen.length + index, 1).flatMap(toPoint);
      return findNearest(others, toSpot(row)).km < APART_KM;
    });
    expect(near).toEqual([]);
  });
});
