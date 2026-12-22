// Who lives and works on the painted dry hills, and at which time of the year. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/hills/fine/sprites.json";
import { makeLife } from "../src/painted/views/hills/life.js";
import { getActs, getNames, watchLife } from "./watch-life.js";

// yearMonth: months since 1 January. at and dry: see getGreenWinterStage and getDryness in season-stage.js.
const APRIL = { yearMonth: 3.5, at: 0.9, dry: 0 };
const JULY = { yearMonth: 6.7, at: 1, dry: 1 };
const NOVEMBER = { yearMonth: 10.4, at: 0.3, dry: 0.1 };

// All that shows in some minutes from an hour on (see watch-life.js).
function watch({ when = APRIL, clock = 10, minutes = 10, step = 1, ...more }) {
  const { yearMonth, ...season } = when;
  return watchLife(
    { makeLife, list },
    { clock, minutes, step, dusk: 21, yearMonth, season, ...more },
  );
}

describe("the dry hills", () => {
  it("has the olive harvest in November, with a break at noon, and not in spring or in the rain", () => {
    const work = watch({ when: NOVEMBER, clock: 9, minutes: 60 });
    expect(getActs(work, "village woman")).toContain("beat");
    expect(getActs(work, "village man")).toContain("crouch");
    // The net stays under the tree until the last olive is home.
    const noon = watch({ when: NOVEMBER, clock: 12.2 });
    expect(getNames(noon)).toContain("net");
    expect(getActs(noon, "village woman")).not.toContain("beat");
    expect(getNames(watch({}))).not.toContain("net");
    const rain = watch({ when: NOVEMBER, clock: 9, minutes: 60, weather: { rain: 1 } });
    expect(getActs(rain, "village woman")).not.toContain("beat");
  });

  it("lets the 2 friends play in the warm months, and leaves their place to the harvest", () => {
    const getEvening = (when) => watch({ when, clock: 17.5, minutes: 100, step: 5 });
    expect(getActs(getEvening(JULY), "village friend")).toContain("play");
    expect(getActs(getEvening(JULY), "village man")).toContain("play");
    expect(getNames(getEvening(JULY))).toContain("table");
    expect(getActs(getEvening(NOVEMBER), "village friend")).not.toContain("play");
    expect(getNames(getEvening(NOVEMBER))).not.toContain("table");
  });

  it("rests the sheep in the shade in the heat of July, and lets cicadas sing", () => {
    const noon = watch({ when: JULY, clock: 13.5, minutes: 60, step: 4 });
    expect(getActs(noon, "sheep")).toContain("lie");
    expect(noon.sounds.cicadas).toBeGreaterThan(0);
    expect(watch({ when: NOVEMBER, clock: 14 }).sounds.cicadas).toBe(0);
    expect(watch({ when: JULY, clock: 23 }).sounds.cicadas).toBe(0);
  });

  it("has storks, swallows and a hoopoe in spring, and none of them in November", () => {
    const spring = getNames(watch({ minutes: 40 }));
    const autumn = getNames(watch({ when: NOVEMBER, minutes: 40 }));
    for (const name of ["stork", "swallowUp", "hoopoePecks"]) {
      expect(spring).toContain(name);
      expect(autumn).not.toContain(name);
    }
  });

  it("opens the wild flowers in spring only", () => {
    const getBloom = (when) => watch({ when, minutes: 0.1 }).values.uBloom;
    expect(getBloom(APRIL)).toBe(1);
    expect(getBloom(NOVEMBER)).toBe(0);
    expect(getBloom({ yearMonth: 0.5, at: 0, dry: 0 })).toBe(0);
  });

  it("walks the flock in and never lets the shepherd jump", () => {
    const { moments } = watch({ when: NOVEMBER, clock: 9, minutes: 60, step: 1 });
    const places = moments.map((all) => all.find(({ piece }) => piece === "village shepherd")?.x);
    expect(places.filter((x) => x !== undefined).length).toBeGreaterThan(900);
    const steps = places.map((x, i) => Math.abs(x - places[i - 1])).filter(Number.isFinite);
    expect(Math.max(...steps)).toBeLessThan(45);
  });

  it("has a small village dog with the flock, and never the huge dog of the steppe", () => {
    const names = getNames(watch({ when: NOVEMBER, clock: 9, minutes: 120, step: 6 }));
    expect(names).toContain("villageDog");
    expect(names).not.toContain("kangal");
  });

  it("has a cat on the wall that sleeps, washes itself and walks away", () => {
    const acts = getActs(watch({ minutes: 60, step: 3 }), "cat");
    for (const act of ["lie", "wash", "sit"]) {
      expect(acts).toContain(act);
    }
  });

  it("leaves the terrace empty at night", () => {
    const night = getNames(watch({ clock: 0, minutes: 120, step: 5 }));
    for (const name of ["village shepherd", "sheep", "village boy", "village friend"]) {
      expect(night).not.toContain(name);
    }
  });

  it("stops the windmill in a storm, and turns it in the wind", () => {
    const getTurns = (weather) =>
      new Set(
        watch({ minutes: 0.2, weather })
          .moments.flat()
          .filter(({ piece }) => piece === "sails")
          .map(({ turn }) => turn),
      );
    expect(getTurns({ isStormy: true, wind: 2 }).size).toBe(1);
    expect(getTurns({}).size).toBeGreaterThan(5);
  });
});
