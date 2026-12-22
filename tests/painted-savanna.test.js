// Who is on the painted savanna, and when. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/savanna/fine/sprites.json";
import { makeLife } from "../src/painted/views/savanna/life.js";
import { getNames, watchLife } from "./watch-life.js";

const NAIROBI = { latitude: -1.29, longitude: 36.82 };
const NIAMEY = { latitude: 13.51, longitude: 2.11 };

// All that shows in some minutes from an hour on (see watch-life.js).
function watch({ clock = 11, minutes = 60, step = 1, dry = 1, place = NAIROBI, ...more }) {
  const season = { at: 1, dry };
  return watchLife({ makeLife, list }, { clock, minutes, step, dusk: 19, place, season, ...more });
}

describe("the savanna", () => {
  it("has zebras near Nairobi, and zebus near Niamey", () => {
    const [east, west] = [NAIROBI, NIAMEY].map((place) =>
      getNames(watch({ place, minutes: 3, clock: 11 })),
    );
    expect(east).toContain("zebraGrazes");
    expect(west).toContain("zebuGrazes");
    expect(west).not.toContain("zebraGrazes");
  });

  it("has elephants, giraffes and people in the course of a day", () => {
    const names = getNames(watch({ minutes: 90 }));
    for (const name of ["elephantDrinks", "calf1", "giraffe1", "bicycle1", "herder1"]) {
      expect(names).toContain(name);
    }
  });

  it("sends the people and the zebus home at night, and not the elephants", () => {
    const names = getNames(watch({ clock: 0, minutes: 60, place: NIAMEY }));
    expect(names).toContain("elephant1");
    for (const name of ["manSits", "womanSits", "pupil1", "herder1", "zebuGrazes"]) {
      expect(names).not.toContain(name);
    }
  });

  it("lets pupils pass only before and after school", () => {
    expect(getNames(watch({ clock: 7, minutes: 45 }))).toContain("pupil1");
    expect(getNames(watch({ clock: 10, minutes: 60 }))).not.toContain("pupil1");
  });

  it("has an empty shade in heavy rain", () => {
    const wet = getNames(watch({ dry: 0, weather: { rain: 1, clouds: 1 } }));
    expect(wet).not.toContain("manSits");
    expect(wet).not.toContain("womanSits");
  });

  it("makes the elephants walk, and never jump", () => {
    const { moments } = watch({ step: 0.25, minutes: 20 });
    const getCalf = (all) => all.find(({ piece }) => piece.startsWith("calf"));
    let seen = 0;
    for (let i = 1; i < moments.length; i++) {
      const [before, now] = [getCalf(moments[i - 1]), getCalf(moments[i])];
      if (before && now) {
        seen += 1;
        expect(Math.abs(now.x - before.x)).toBeLessThan(6);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });
});
