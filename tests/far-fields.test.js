// The farms in the far fields: a farm stands free, so no tree looks like it grows through a house.

import { describe, expect, it } from "vitest";
import { WORLD_HEIGHT } from "../src/background/drawing/canvas.js";
import { FIELD_ROW_COUNT, getFarms, getHedgeTrees } from "../src/background/drawing/far-fields.js";
import { getFarmLook } from "../src/background/places/farms.js";

// A long stretch of the world, with no water in front, so many farms and trees stand on it.
const FROM_X = 0;
const TO_X = 20000;
const noWater = () => WORLD_HEIGHT;

function getFarmsOfAllRows() {
  const rows = [];
  for (let rowNumber = 1; rowNumber < FIELD_ROW_COUNT; rowNumber++) {
    rows.push({ rowNumber, farms: getFarms(rowNumber, FROM_X, TO_X, noWater) });
  }
  return rows;
}

describe("the farms in the far fields", () => {
  it("has farms on the stretch, so the checks below test something", () => {
    const farmCount = getFarmsOfAllRows().reduce((sum, row) => sum + row.farms.length, 0);
    expect(farmCount).toBeGreaterThan(10);
  });

  it("has its yard tree beside the house, not behind it", () => {
    for (const { farms } of getFarmsOfAllRows()) {
      for (const farm of farms) {
        expect(farm.treeX + farm.treeRadius).toBeLessThanOrEqual(farm.leftX);
      }
    }
  });

  it("gives the farms of each row different house walls, and a barn to about 70 in 100", () => {
    for (const { rowNumber, farms } of getFarmsOfAllRows()) {
      if (farms.length < 20) {
        continue;
      }
      const looks = farms.map((farm) => getFarmLook(farm.worldX));
      const wallKinds = new Set(looks.map((look) => JSON.stringify(look.walls)));
      expect(wallKinds.size, `row ${rowNumber}`).toBeGreaterThan(1);
      const barnShare = looks.filter((look) => look.hasBarn).length / looks.length;
      expect(barnShare, `row ${rowNumber}`).toBeGreaterThan(0.5);
      expect(barnShare, `row ${rowNumber}`).toBeLessThan(0.9);
    }
  });

  it("has no hedge tree in the farm or its yard tree", () => {
    for (const { rowNumber, farms } of getFarmsOfAllRows()) {
      const trees = getHedgeTrees(rowNumber, FROM_X, TO_X, farms);
      for (const farm of farms) {
        const farmLeftX = farm.treeX - farm.treeRadius;
        for (const x of trees.xs) {
          const isInFarm = x + trees.radius > farmLeftX && x - trees.radius < farm.rightX;
          expect(isInFarm, `row ${rowNumber}: a tree at ${x} in the farm at ${farm.leftX}`).toBe(
            false,
          );
        }
      }
    }
  });
});
