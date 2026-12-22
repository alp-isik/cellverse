// Who lives at the painted oasis, in which part of the world, and what the wind does with the sand. It follows from the
// clock alone.

import { describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import list from "../src/painted/views/desert/fine/sprites.json";
import { getDust, getLand, makeLife } from "../src/painted/views/desert/life.js";
import { getJourney } from "../src/painted/whole/journey.js";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.5, isStormy: false };
const RIYADH = { latitude: 24.7, longitude: 46.7 };
const PHOENIX = { latitude: 33.4, longitude: -112 };
const ALICE_SPRINGS = { latitude: -23.7, longitude: 133.9 };

// All that shows in some minutes from an hour on: { moments (the sprites of each one), sounds, values }.
function watch({ day = 0, clock = 9, minutes = 60, step = 2, weather = {}, ...more }) {
  const { place = RIYADH, yearMonth = 4.5 } = more;
  const drawn = [];
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addFigure: () => drawn.push({ piece: "walker" }),
      addLine: () => {},
      addGlow: () => {},
    },
    art: { walkerList },
    screen: { setPalettes: vi.fn() },
  });
  const moments = [];
  let info;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    const hour = clock + seconds / 3600;
    const night = hour < 5 || hour > 20 ? 1 : 0;
    info = life.draw({
      time: START + day * 24 * 3600 + hour * 3600,
      clock: hour,
      hour: {
        night,
        lamp: night,
        beams: 1 - night,
        lowSun: 0,
        shadow: 0.6,
        mist: [200, 220, 240],
      },
      season: getSeason({ at: 1 }),
      yearMonth,
      place,
      weather: { ...CLEAR, ...weather },
      sun: { x: 320, y: 40, isSun: night === 0, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow));
  }
  return { moments, ...info };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("getJourney", () => {
  const way = { length: 10, speed: 2, stops: [{ at: 4, wait: 5 }] };

  it("walks, waits at its stop, and goes on to the end", () => {
    expect(getJourney(way, 1)).toEqual({ meters: 2, stop: -1, waited: 0 });
    expect(getJourney(way, 5)).toEqual({ meters: 4, stop: 0, waited: 3 });
    expect(getJourney(way, 8)).toEqual({ meters: 6, stop: -1, waited: 0 });
  });

  it("gives nothing before the start and after the end", () => {
    expect(getJourney(way, -1)).toBe(null);
    expect(getJourney(way, 10.1)).toBe(null);
  });
});

describe("the oasis", () => {
  it("knows the deserts of America and Australia", () => {
    expect(getLand(RIYADH)).toBe("oldWorld");
    expect(getLand({ latitude: 16.8, longitude: -3 })).toBe("oldWorld");
    expect(getLand(PHOENIX)).toBe("america");
    expect(getLand(ALICE_SPRINGS)).toBe("australia");
  });

  it("has camels and their herder in Africa and Asia only, and a roadrunner in America", () => {
    const riyadh = getNames(watch({}));
    for (const name of ["camel1", "camelDrinks", "calf1", "herder1", "basket1"]) {
      expect(riyadh).toContain(name);
    }
    expect(riyadh).not.toContain("roadrunner1");
    const phoenix = getNames(watch({ place: PHOENIX }));
    expect(phoenix).toContain("roadrunner1");
    expect(phoenix).toContain("walker");
    for (const place of [PHOENIX, ALICE_SPRINGS]) {
      const names = getNames(watch({ place }));
      expect(names).not.toContain("camel1");
      expect(names).not.toContain("herder1");
    }
  });

  it("has a fennec at night, and a coyote in America", () => {
    expect(getNames(watch({ clock: 22 }))).toContain("fennec1");
    expect(getNames(watch({ clock: 22, place: PHOENIX }))).toContain("coyote1");
    expect(getNames(watch({}))).not.toContain("fennec1");
  });

  it("never lets the camels jump, also not at the pool", () => {
    const { moments } = watch({ step: 0.5 });
    const getLast = (all) => all.find(({ piece }) => piece.startsWith("calf"))?.x ?? null;
    const places = moments.map(getLast);
    expect(places.filter((x) => x !== null).length).toBeGreaterThan(200);
    places.forEach((x, i) => {
      if (x !== null && i > 0 && places[i - 1] !== null) {
        expect(Math.abs(x - places[i - 1])).toBeLessThan(20);
      }
    });
  });

  it("hides the family behind the truck when they come", () => {
    const days = Array.from({ length: 8 }, (_, day) => day);
    let count = 0;
    for (const day of days) {
      const { moments } = watch({ day, clock: 17.59, minutes: 2, step: 0.25 });
      const first = moments.find((all) => all.some(({ piece }) => piece.startsWith("family")));
      if (first !== undefined) {
        const family = first.find(({ piece }) => piece.startsWith("family"));
        const truck = first.find(({ piece }) => piece === "truck");
        expect(Math.abs(truck.x - family.x)).toBeLessThan(20);
        expect(truck.far).toBeLessThan(family.far);
        count += 1;
      }
    }
    expect(count).toBeGreaterThan(3);
  });

  it("has green dates in summer, ripe ones in autumn, and none in spring", () => {
    const getDates = (yearMonth) => getNames(watch({ yearMonth, minutes: 0.1 }));
    expect(getDates(6)).toContain("datesGreen");
    expect(getDates(9)).toContain("datesRipe");
    expect(getDates(3)).not.toContain("datesRipe");
  });

  it("fills the air with dust in a strong wind, and the rain takes it out", () => {
    expect(getDust({ wind: 0.6, rain: 0 })).toBe(0);
    expect(getDust({ wind: 2.2, rain: 0 })).toBe(1);
    expect(getDust({ wind: 2.2, rain: 1 })).toBe(0);
    const { values } = watch({ minutes: 0.1, weather: { wind: 2.2 } });
    expect(values.uFog).toBeGreaterThan(0.5);
    // More red than blue.
    expect(values.uMist[0]).toBeGreaterThan(values.uMist[2] * 1.5);
    expect(watch({ minutes: 0.1 }).values.uFog).toBe(undefined);
    const names = getNames(watch({ clock: 16.3, minutes: 20, weather: { wind: 2.1 } }));
    expect(names).not.toContain("boyRuns");
  });
});
