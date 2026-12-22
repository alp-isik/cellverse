// Who lives on the painted steppe, in which land and at which time of the year. It follows from the clock alone.

import { describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import list from "../src/painted/views/steppe/fine/sprites.json";
import { getLand, makeLife } from "../src/painted/views/steppe/life.js";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.6, isStormy: false };
const KONYA = { latitude: 37.9, longitude: 32.5 };
const ASTANA = { latitude: 51.2, longitude: 71.4 };
const ULAANBAATAR = { latitude: 47.9, longitude: 106.9 };
const DENVER = { latitude: 39.7, longitude: -105 };
// yearMonth: months since 1 January. at and dry: see getStage and getSteppeYear in season-stage.js.
const MAY = { yearMonth: 4.4, at: 0.6, dry: 0.05 };
const JULY = { yearMonth: 6.6, at: 1, dry: 1 };
const NOVEMBER = { yearMonth: 10.6, at: 2.5, dry: 1 };
const JANUARY = { yearMonth: 0.6, at: 4, dry: 1 };

// All that shows in some minutes from an hour on: { moments (the sprites of each one), glows, sounds, values }.
function watch({ when = MAY, day = 0, clock = 10, minutes = 60, step = 2, ...more }) {
  const { place = KONYA, weather = {} } = more;
  const drawn = [];
  let glows = 0;
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addFigure: () => drawn.push({ piece: "walker" }),
      addLine: () => {},
      addGlow: () => (glows += 1),
    },
    art: { walkerList },
    screen: { setPalettes: vi.fn() },
  });
  const moments = [];
  let info;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    const hour = clock + seconds / 3600;
    const night = hour < 5 || hour > 20.5 ? 1 : 0;
    info = life.draw({
      time: START + day * 24 * 3600 + hour * 3600,
      clock: hour,
      hour: { night, lamp: night, beams: 1 - night, lowSun: 0, shadow: 0.6 },
      season: getSeason({ at: when.at, dry: when.dry }),
      yearMonth: when.yearMonth,
      place,
      weather: { ...CLEAR, ...weather },
      sun: { x: 320, y: 40, isSun: night === 0, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow));
  }
  return { moments, glows, ...info };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("the steppe", () => {
  it("knows its lands", () => {
    expect(getLand(KONYA)).toBe("anatolia");
    expect(getLand({ latitude: 47, longitude: 33 })).toBe("europe");
    expect(getLand(ASTANA)).toBe("kazakhstan");
    expect(getLand(ULAANBAATAR)).toBe("mongolia");
    expect(getLand(DENVER)).toBe("america");
  });

  it("has the flock, the woman at the fountain, horses, a rider and a train", () => {
    const names = getNames(watch({ minutes: 120 }));
    for (const name of [
      ...["sheepGrazes", "shepherdLeans", "dogLies", "womanFills", "horseGrazes", "horseRuns"],
      ...["rider1", "locomotive", "dining", "minibus", "magpie", "squirrel", "larkFlies"],
    ]) {
      expect(names).toContain(name);
    }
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
    expect(names).toContain("walker");
    expect(names).toContain("horseGrazes");
    expect(names).not.toContain("sheepGrazes");
    expect(names).not.toContain("womanFills");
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
    const day = watch({ minutes: 60 });
    const withTrain = day.moments.filter((all) => all.some(({ piece }) => piece === "coach"));
    expect(withTrain.length).toBeGreaterThan(3);
    const night = watch({ clock: 22, minutes: 60 });
    expect(night.glows).toBeGreaterThan(day.glows + 100);
  });

  it("walks the flock in and never lets it jump", () => {
    const { moments } = watch({ minutes: 60, step: 0.5 });
    const places = moments.map(
      (all) => all.find(({ piece }) => piece.startsWith("shepherd"))?.x ?? null,
    );
    expect(places.filter((x) => x !== null).length).toBeGreaterThan(300);
    places.forEach((x, i) => {
      if (x !== null && i > 0 && places[i - 1] !== null) {
        expect(Math.abs(x - places[i - 1])).toBeLessThan(30);
      }
    });
  });
});
