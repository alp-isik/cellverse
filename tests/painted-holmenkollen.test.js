// What happens at Holmenkollen, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/holmenkollen/fine/sprites.json";
import { makeLife } from "../src/painted/views/holmenkollen/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });

describe("Holmenkollen", () => {
  it("flies the flag on the ski jump by day, and takes it down at night", () => {
    expect(getNames(watch({ clock: 14 })).has("flag")).toBe(true);
    expect(getNames(watch({ clock: 23 })).has("flag")).toBe(false);
  });

  it("lights the stadium in the evening, and not when everybody sleeps", () => {
    const getStadium = (clock) => watch({ clock }).values.uLitSorts[2];
    expect(getStadium(20)).toBe(1);
    expect(getStadium(2)).toBe(0);
  });
});
