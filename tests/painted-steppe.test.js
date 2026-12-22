// Who lives on the painted steppe, in which land and at which time of the year. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/steppe/fine/sprites.json";
import { getLand, makeLife } from "../src/painted/views/steppe/life.js";
import { getActs, getNames, watchLife } from "./watch-life.js";

const KONYA = { latitude: 37.9, longitude: 32.5 };
const ASTANA = { latitude: 51.2, longitude: 71.4 };
const ULAANBAATAR = { latitude: 47.9, longitude: 106.9 };
const DENVER = { latitude: 39.7, longitude: -105 };
// yearMonth: months since 1 January. at and dry: see getStage and getSteppeYear in season-stage.js.
const MAY = { yearMonth: 4.4, at: 0.6, dry: 0.05 };
const JULY = { yearMonth: 6.6, at: 1, dry: 1 };
const NOVEMBER = { yearMonth: 10.6, at: 2.5, dry: 1 };
const JANUARY = { yearMonth: 0.6, at: 4, dry: 1 };

// All that shows in some minutes from an hour on (see watch-life.js).
function watch({ when = MAY, clock = 10, minutes = 60, step = 4, place = KONYA, ...more }) {
  const { yearMonth, ...season } = when;
  return watchLife(
    { makeLife, list },
    { clock, minutes, step, dusk: 20.5, place, yearMonth, season, ...more },
  );
}

describe("the steppe", () => {
  it("knows its lands", () => {
    expect(getLand(KONYA)).toBe("anatolia");
    expect(getLand({ latitude: 47, longitude: 33 })).toBe("europe");
    expect(getLand(ASTANA)).toBe("kazakhstan");
    expect(getLand(ULAANBAATAR)).toBe("mongolia");
    expect(getLand(DENVER)).toBe("america");
  });

  it("has the flock, the woman at the fountain, horses, a rider and a train", () => {
    const day = watch({ minutes: 150, step: 4 });
    const names = getNames(day);
    for (const name of [
      ...["sheep", "village shepherd", "kangal", "village woman", "horse", "steppe rider"],
      ...["saddle", "locomotive", "dining", "minibus", "magpie", "squirrel", "larkFlies"],
    ]) {
      expect(names).toContain(name);
    }
    expect(getActs(day, "sheep")).toContain("graze");
    expect(getActs(day, "sheep")).toContain("drink");
    expect(getActs(day, "kangal")).toContain("lie");
    expect(getActs(day, "village woman")).toContain("bendDown");
  });

  it("has storks in Anatolia from spring to summer, and only their empty nest in winter", () => {
    expect(getNames(watch({}))).toContain("stork");
    expect(getNames(watch({}))).toContain("nestYoung");
    const winter = getNames(watch({ when: JANUARY }));
    expect(winter).toContain("nest");
    expect(winter).not.toContain("stork");
    expect(getNames(watch({ place: ULAANBAATAR }))).not.toContain("stork");
  });

  it("has a round tent in Mongolia all year, in Kazakhstan in summer, and none in Anatolia", () => {
    const hasTent = (place, when) => getNames(watch({ place, when, minutes: 0.1 })).has("tent");
    expect(hasTent(ULAANBAATAR, JANUARY)).toBe(true);
    expect(hasTent(ASTANA, JULY)).toBe(true);
    expect(hasTent(ASTANA, JANUARY)).toBe(false);
    expect(hasTent(KONYA, JULY)).toBe(false);
  });

  it("has walkers and no flock in America", () => {
    const names = getNames(watch({ place: DENVER, minutes: 120 }));
    expect(names).toContain("couple man");
    expect(names).toContain("horse");
    expect(names).not.toContain("sheep");
    expect(names).not.toContain("village woman");
  });

  it("harvests in July, ploughs in October, and rests in winter", () => {
    const getWork = (when) => {
      const names = getNames(watch({ when, minutes: 1 }));
      return ["harvester", "tractor"].filter((name) => names.has(name));
    };
    expect(getWork(JULY)).toEqual(["harvester"]);
    expect(getWork({ ...NOVEMBER, yearMonth: 9.5 })).toEqual(["tractor"]);
    expect(getWork(JANUARY)).toEqual([]);
  });

  it("turns the grass first and the tree after it, and has blossom only in spring", () => {
    const getValues = (when) => watch({ when, minutes: 0.1 }).values;
    expect(getValues(MAY).uFallen).toBeLessThan(0.1);
    // The mask holds the grass up to 0.55, and the leaves from 0.6 to 0.97.
    expect(getValues(JULY).uFallen).toBeCloseTo(0.56);
    expect(getValues(JANUARY).uFallen).toBeCloseTo(0.98);
    // At the end of winter the tree is still bare.
    expect(getValues({ yearMonth: 2.5, at: 0, dry: 1 }).uFallen).toBeCloseTo(0.98);
    expect(getValues({ yearMonth: 3.2, at: 0.1, dry: 0.45 }).uBlossom).toBeGreaterThan(0.5);
    expect(getValues(JULY).uBlossom).toBe(0);
    expect(getValues(MAY).uBloom).toBe(1);
    expect(getValues(JULY).uBloom).toBe(0);
  });

  it("has a fox and blowing snow in a white winter", () => {
    const winter = watch({ when: JANUARY, minutes: 90, weather: { wind: 1.8 } });
    expect(getNames(winter)).toContain("fox");
    expect(getNames(winter)).toContain("foxJumps");
    const low = winter.moments[0].filter(
      ({ piece, foot }) => piece.startsWith("streak") && foot > 257,
    );
    expect(low.length).toBeGreaterThan(20);
    expect(getNames(watch({ when: MAY }))).not.toContain("fox");
  });

  it("rolls loud when the train is near, and lights its windows at night", () => {
    const day = watch({ minutes: 120 });
    const withTrain = day.moments.filter((all) => all.some(({ piece }) => piece === "coach"));
    expect(withTrain.length).toBeGreaterThan(3);
    const night = watch({ clock: 21, minutes: 120 });
    expect(night.glows).toBeGreaterThan(day.glows + 100);
  });

  it("walks the flock in and never lets it jump", () => {
    const { moments } = watch({ minutes: 60, step: 1 });
    const places = moments.map((all) => all.find(({ piece }) => piece === "village shepherd")?.x);
    expect(places.filter((x) => x !== undefined).length).toBeGreaterThan(900);
    const steps = places.map((x, i) => Math.abs(x - places[i - 1])).filter(Number.isFinite);
    expect(Math.max(...steps)).toBeLessThan(45);
  });
});
