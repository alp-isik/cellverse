// How much water runs over the falls of the Akerselva, and when leaves drift there.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/akerselva/fine/sprites.json";
import { getFlow, makeLife } from "../src/painted/views/akerselva/life.js";
import { getNames, watchLife } from "./watch-life.js";

const DRY = { rain: 0 };
const SPRING = { at: 0.1, ice: 0 };
const SUMMER = { at: 1.2, ice: 0 };
const WINTER = { at: 4, ice: 1 };
const watch = (options) =>
  watchLife({ makeLife, list }, { clock: 13, minutes: 2, step: 4, ...options });

describe("the falls of the Akerselva", () => {
  it("are high when the snow melts and after rain, and low in the frost", () => {
    const summer = getFlow({ season: SUMMER, weather: DRY });
    expect(summer).toBe(1);
    expect(getFlow({ season: SPRING, weather: DRY })).toBeGreaterThan(summer);
    expect(getFlow({ season: SUMMER, weather: { rain: 1 } })).toBeGreaterThan(summer);
    expect(getFlow({ season: WINTER, weather: DRY })).toBeLessThan(summer);
  });

  it("have only clouds of drops, and no people, animals or boats", () => {
    const names = getNames(watch({ season: { at: 1 } }));
    expect([...names].sort()).toEqual(["cloudRagged", "cloudSoft"]);
  });

  it("have leaves in the air in autumn, and none in summer", () => {
    expect(watch({ season: { at: 2 } }).lines).toBeGreaterThan(0);
    expect(watch({ season: { at: 1 } }).lines).toBe(0);
  });
});
