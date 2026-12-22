// The sound of a place: who can be heard when, which recordings a view plays, and the sounds that are made in code.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { VOICES, getMoment } from "../src/painted/sound/recordings.js";
import { makeSoundscape } from "../src/painted/sound/soundscape.js";
import { makeKnock, makeNoise, makeThunder } from "../src/painted/sound/synth.js";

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
    expect(listen(13)).toEqual(["bees", "ducks", "small-birds"]);
    expect(listen(21.5)).toContain("blackbird");
    expect(listen(23.5)).toEqual(["crickets", "ducks", "frogs", "owl"]);
  });

  it("is quiet in the rain, but for the ducks", () => {
    expect(listen(13, { weather: { rain: 0.8 } })).toEqual(["ducks"]);
  });

  it("is still in deep winter", () => {
    expect(listen(13, { at: 4 })).toEqual([]);
    expect(listen(23.5, { at: 4 })).toEqual(["owl"]);
  });
});

// An audio context that plays nothing: each of its parts can be called and set, and gives the same part again.
function makeQuietContext() {
  const numbers = { sampleRate: 100, duration: 1 };
  const part = new Proxy(function () {}, {
    get: (target, name) => numbers[name] ?? part,
    set: () => true,
    apply: () => part,
  });
  return part;
}

describe("the recordings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // The names of the recordings that a view asks for in its first moment.
  function getLoaded({ clock = 13, rain = 0, sounds }) {
    const loaded = new Set();
    vi.stubGlobal("fetch", async (url) => {
      loaded.add(url.split("/").at(-2));
      return { ok: false, status: 404 };
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const state = {
      time: 1000,
      clock,
      weather: { ...CALM, rain },
      sky: { sunTimes: { sunrise: 4.5, sunset: 21.8 } },
      strike: null,
    };
    const info = { season: getSeason({ at: 1 }), hour: { night: clock > 22.5 ? 1 : 0 }, sounds };
    makeSoundscape(makeQuietContext(), null).update(state, info, 0);
    return [...loaded].sort();
  }

  it("has water and animals at the lake park", () => {
    expect(getLoaded({})).toEqual(["bees", "ducks", "small-birds", "water"]);
    expect(getLoaded({ clock: 23.5 })).toEqual(["crickets", "ducks", "frogs", "owl", "water"]);
  });

  it("has no water and no animals in a street, day or night", () => {
    const sounds = { isSilentNight: true, leaves: 0.3 };
    expect(getLoaded({ sounds })).toEqual([]);
    expect(getLoaded({ sounds, clock: 23.5 })).toEqual([]);
  });

  it("has no small waves where the water is a fall or the sea", () => {
    expect(getLoaded({ sounds: { water: { volume: 0.1, hertz: 600 } } })).toEqual([]);
    expect(getLoaded({ sounds: { water: { lake: 0.4 } } })).toEqual(["water"]);
  });

  it("has single drops in drizzle, and heavy rain in a cloudburst", () => {
    expect(getLoaded({ sounds: {}, rain: 0.12 })).toEqual(["rain-light"]);
    expect(getLoaded({ sounds: {}, rain: 1 })).toEqual(["rain-heavy"]);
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
    knock: () => makeKnock(RATE, makeRandom()),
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
    for (const name of ["knock", "thunder"]) {
      const samples = SOUNDS[name]();
      expect(Math.abs(samples[0]), name).toBeLessThan(0.01);
      expect(Math.abs(samples.at(-1)), name).toBeLessThan(0.02);
    }
  });
});
