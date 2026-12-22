// Who lives and works on the painted dry hills, and at which time of the year. It follows from the clock alone.

import { describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import list from "../src/painted/views/hills/fine/sprites.json";
import { makeLife } from "../src/painted/views/hills/life.js";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.6, isStormy: false };
// yearMonth: months since 1 January. at and dry: see getGreenWinterStage and getDryness in season-stage.js.
const APRIL = { yearMonth: 3.5, at: 0.9, dry: 0 };
const JULY = { yearMonth: 6.7, at: 1, dry: 1 };
const NOVEMBER = { yearMonth: 10.4, at: 0.3, dry: 0.1 };

// All that shows in some minutes from an hour on: { moments (the sprites of each one), sounds, values }.
function watch({ when = APRIL, clock = 10, minutes = 10, step = 1, weather = {} }) {
  const drawn = [];
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addFigure: () => {},
      addLine: () => {},
      addGlow: () => {},
    },
    art: { walkerList },
    screen: { setPalettes: vi.fn() },
  });
  const isNight = clock < 5 || clock > 21;
  const moments = [];
  let info;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    info = life.draw({
      time: START + clock * 3600 + seconds,
      clock: clock + seconds / 3600,
      hour: {
        night: isNight ? 1 : 0,
        lamp: isNight ? 1 : 0,
        beams: isNight ? 0 : 1,
        lowSun: 0,
        shadow: 0.6,
      },
      season: getSeason({ at: when.at, dry: when.dry }),
      yearMonth: when.yearMonth,
      weather: { ...CLEAR, ...weather },
      sun: { x: 320, y: 40, isSun: !isNight, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow));
  }
  return { moments, ...info };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("the dry hills", () => {
  it("has the olive harvest in November, with a break at noon, and not in spring or in the rain", () => {
    const work = getNames(watch({ when: NOVEMBER }));
    for (const name of ["beatsHigh", "beatsLow", "picksLow", "net", "crates"]) {
      expect(work).toContain(name);
    }
    const noon = getNames(watch({ when: NOVEMBER, clock: 12.2 }));
    expect(noon).toContain("net");
    expect(noon).not.toContain("beatsHigh");
    expect(getNames(watch({}))).not.toContain("net");
    expect(getNames(watch({ when: NOVEMBER, weather: { rain: 1 } }))).not.toContain("net");
  });

  it("lets the 2 friends play in the warm months, and leaves their place to the harvest", () => {
    const evenings = [17.5, 18.5, 19.5];
    const getEvening = (when) =>
      new Set(evenings.flatMap((clock) => [...getNames(watch({ when, clock }))]));
    expect(getEvening(JULY)).toContain("friendsPlay");
    expect(getEvening(NOVEMBER)).not.toContain("friendsPlay");
  });

  it("rests the sheep in the shade in the heat of July, and lets cicadas sing", () => {
    const noon = watch({ when: JULY, clock: 14 });
    expect(getNames(noon)).toContain("sheepLies");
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

  it("walks the flock in and never lets it jump", () => {
    const { moments } = watch({ when: NOVEMBER, clock: 9, minutes: 30, step: 0.5 });
    const getShepherd = (all) => all.find(({ piece }) => piece.startsWith("shepherd"));
    const places = moments.map(getShepherd).filter(Boolean);
    expect(places.length).toBeGreaterThan(100);
    expect(places[0].x).toBeLessThan(0);
    for (let i = 1; i < places.length; i++) {
      expect(Math.abs(places[i].x - places[i - 1].x)).toBeLessThan(25);
    }
    expect(places.at(-1).piece).toBe("shepherdLeans");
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
