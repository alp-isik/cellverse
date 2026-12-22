// Who is in the painted harbour, and when. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/harbour/fine/sprites.json";
import { makeLife } from "../src/painted/views/harbour/life.js";
import { getActs, getNames, watchLife } from "./watch-life.js";

const SUMMER = { at: 1 };
const RAIN = { rain: 0.5, cover: 1, clouds: 1 };

function watch({ clock = 12, minutes = 60, step = 3, season = SUMMER, ...more } = {}) {
  return watchLife({ makeLife, list }, { clock, minutes, step, dusk: 21, season, ...more });
}

describe("the harbour", () => {
  it("has the old sailor by day, and not at night or in the rain", () => {
    expect(getNames(watch())).toContain("harbour sailor");
    expect(getNames(watch({ clock: 23 }))).not.toContain("harbour sailor");
    expect(getNames(watch({ weather: RAIN }))).not.toContain("harbour sailor");
  });

  it("lets nobody sit there like a picture: the sailor works, gets up and looks at the sea", () => {
    const acts = getActs(watch({ minutes: 90 }), "harbour sailor");
    for (const act of ["mend", "hips", "look"]) {
      expect(acts).toContain(act);
    }
  });

  it("has a docker at the ropes also in the rain, but nobody in a storm", () => {
    expect(getActs(watch({ weather: RAIN }), "harbour docker")).toContain("rope");
    const names = getNames(watch({ weather: { ...RAIN, isStormy: true } }));
    for (const name of ["harbour docker", "harbour woman", "harbour angler", "family boy"]) {
      expect(names).not.toContain(name);
    }
  });

  it("always has exactly one cat", () => {
    for (const all of watch({ minutes: 30, step: 7 }).moments) {
      expect(all.filter(({ piece }) => piece === "cat")).toHaveLength(1);
    }
  });

  it("gets wet stones in the rain and at night", () => {
    const getWet = (more) => watch({ minutes: 0.1, ...more }).values.uWet;
    const dry = getWet({});
    expect(getWet({ weather: { rain: 1 } })).toBeGreaterThan(dry + 0.5);
    expect(getWet({ clock: 23 })).toBeGreaterThan(dry + 0.3);
  });
});
