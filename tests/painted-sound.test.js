// The sound of a place: who can be heard when, which recordings a view plays, and the thunder.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { VOICES, getMoment } from "../src/painted/sound/recordings.js";
import { makeSoundscape } from "../src/painted/sound/soundscape.js";
import { makeThunder } from "../src/painted/sound/synth.js";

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

  it("has wind, water and animals at the lake park", () => {
    expect(getLoaded({})).toEqual(["bees", "ducks", "small-birds", "water", "wind"]);
    expect(getLoaded({ clock: 23.5 })).toEqual([
      "crickets",
      "ducks",
      "frogs",
      "owl",
      "water",
      "wind",
    ]);
  });

  it("has only a little wind in a street, day or night", () => {
    const sounds = { isSilentNight: true, leaves: 0.3 };
    expect(getLoaded({ sounds })).toEqual(["wind"]);
    expect(getLoaded({ sounds, clock: 23.5 })).toEqual(["wind"]);
  });

  it("has the water that a view names, and no other", () => {
    expect(getLoaded({ sounds: { surf: 0.4 } })).toEqual(["surf"]);
    expect(getLoaded({ sounds: { waterfall: 0.8 } })).toEqual(["waterfall"]);
    expect(getLoaded({ sounds: { lake: 0.4 } })).toEqual(["water"]);
    expect(getLoaded({ sounds: {} })).toEqual([]);
  });

  it("has single drops in drizzle, and heavy rain in a cloudburst", () => {
    expect(getLoaded({ sounds: {}, rain: 0.12 })).toEqual(["rain-light"]);
    expect(getLoaded({ sounds: {}, rain: 1 })).toEqual(["rain-heavy"]);
  });
});

describe("the thunder", () => {
  // A fixed row of numbers, so each run hears the same.
  let number = 1;
  const random = () => (number = (number * 16807) % 2147483647) / 2147483647;
  const samples = makeThunder(8000, 1, random);

  it("is not louder than a speaker can play, and not silent", () => {
    const most = samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
    expect(most).toBeLessThan(1.3);
    expect(most).toBeGreaterThan(0.02);
  });

  it("starts and ends softly, so nothing clicks", () => {
    expect(Math.abs(samples[0])).toBeLessThan(0.01);
    expect(Math.abs(samples.at(-1))).toBeLessThan(0.02);
  });
});
