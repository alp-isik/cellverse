// The sound of the lake: who can be heard when, and the made sounds of water, wood and thunder.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { VOICES, getMoment } from "../src/painted/sound/recordings.js";
import {
  makeDrops,
  makeKnock,
  makeLap,
  makeNoise,
  makeThunder,
} from "../src/painted/sound/synth.js";

const CALM = { rain: 0, snow: 0, hail: 0, cover: 0, wind: 0.5, isStormy: false };

// Who can sound at an hour, in alphabetical order.
function listen(clock, { at = 1, weather = {} } = {}) {
  const night = clock < 4 || clock > 22.5 ? 1 : 0;
  const state = {
    clock,
    weather: { ...CALM, ...weather },
    sky: { sunTimes: { sunrise: 4.5, sunset: 21.8 } },
  };
  const moment = getMoment(state, { season: getSeason({ at }), hour: { night } });
  return VOICES.filter(({ getShare }) => getShare(moment) > 0.2)
    .map(({ name }) => name)
    .sort();
}

describe("the voices of the lake", () => {
  it("has bees at noon, a blackbird in the evening, and crickets, frogs and the owl at night", () => {
    expect(listen(13)).toEqual(["bees", "ducks", "rope", "smallBirds"]);
    expect(listen(21.5)).toContain("blackbird");
    expect(listen(23.5)).toEqual(["crickets", "ducks", "frogs", "owl", "rope"]);
  });

  it("is quiet in the rain, but for the ducks and the rope", () => {
    expect(listen(13, { weather: { rain: 0.8 } })).toEqual(["ducks", "rope"]);
  });

  it("is still in deep winter", () => {
    expect(listen(13, { at: 4 })).toEqual([]);
    expect(listen(23.5, { at: 4 })).toEqual(["owl"]);
  });
});

describe("the made sounds", () => {
  const RATE = 8000;
  // A fixed row of numbers, so each run hears the same.
  const makeRandom = () => {
    let state = 1;
    return () => (state = (state * 16807) % 2147483647) / 2147483647;
  };
  const SOUNDS = {
    noise: () => makeNoise(RATE, 2, makeRandom()),
    lap: () => makeLap(RATE, makeRandom()),
    knock: () => makeKnock(RATE, makeRandom()),
    drops: () => makeDrops(RATE, 2, 90, makeRandom()),
    thunder: () => makeThunder(RATE, 1, makeRandom()),
  };

  it("never gets louder than a speaker can play, and is never silent", () => {
    for (const [name, make] of Object.entries(SOUNDS)) {
      const most = make().reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
      expect(most, name).toBeLessThan(1.3);
      expect(most, name).toBeGreaterThan(0.02);
    }
  });

  it("starts and ends softly, so nothing clicks", () => {
    for (const name of ["lap", "knock", "thunder"]) {
      const samples = SOUNDS[name]();
      expect(Math.abs(samples[0]), name).toBeLessThan(0.01);
      expect(Math.abs(samples.at(-1)), name).toBeLessThan(0.02);
    }
  });
});
