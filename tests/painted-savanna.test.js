// Who is on the painted savanna, and when. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import list from "../src/painted/views/savanna/fine/sprites.json";
import { makeLife } from "../src/painted/views/savanna/life.js";
import { makeStage } from "../src/painted/whole/stage.js";

const NAIROBI = { latitude: -1.29, longitude: 36.82 };
const NIAMEY = { latitude: 13.51, longitude: 2.11 };
const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.4, isStormy: false };

// All that shows in some minutes at an hour: the sprites of each moment.
function watch({ clock = 11, minutes = 60, step = 1, dry = 1, place = NAIROBI, weather = {} }) {
  const drawn = [];
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addLine: () => {},
      addGlow: () => {},
    },
  });
  const isNight = clock < 5 || clock > 19;
  const moments = [];
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    life.draw({
      time: START + clock * 3600 + seconds,
      clock,
      hour: {
        night: isNight ? 1 : 0,
        lamp: isNight ? 1 : 0,
        beams: isNight ? 0 : 1,
        lowSun: 0,
        shadow: 0.6,
      },
      season: getSeason({ at: 1, dry }),
      weather: { ...CLEAR, ...weather },
      place,
      sun: { x: 320, y: 100, isSun: !isNight, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    // Without the shadows: they have the names of their things.
    moments.push(drawn.filter(({ mode }) => mode !== 1));
  }
  return moments;
}

const getNames = (moments) => new Set(moments.flat().map(({ piece }) => piece));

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
    const moments = watch({ step: 0.25, minutes: 20 });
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
