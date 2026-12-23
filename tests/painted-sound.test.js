// @vitest-environment jsdom
// The sound of a place: who can be heard when, which recordings a view plays, and the thunder.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { VOICES, getMoment } from "../src/painted/sound/recordings.js";
import { makeSoundscape } from "../src/painted/sound/soundscape.js";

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

describe("a recording on a bad line", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("comes with a later try, and the ones that are there do not wait for it", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(Math, "random").mockReturnValue(0);
    // The wind and the first call of the ducks do not load.
    let isBad = true;
    const isBadFile = (url) => url.includes("/wind/") || url.includes("/ducks/1.");
    vi.stubGlobal("fetch", async (url) => ({
      ok: !(isBad && isBadFile(url)),
      status: 503,
      arrayBuffer: async () => url,
    }));
    const ctx = makeWatchedContext();
    const soundscape = makeSoundscape(ctx, ctx.destination);
    const state = {
      time: 1000,
      clock: 13,
      weather: CALM,
      sky: { sunTimes: { sunrise: 4.5, sunset: 21.8 } },
      strike: null,
    };
    const info = { season: getSeason({ at: 1 }), hour: { night: 0 } };
    const play = async (from, to) => {
      for (let at = from; at < to; at += 0.5) {
        soundscape.update(state, info, at);
        await vi.advanceTimersByTimeAsync(500);
      }
    };
    const getPlayed = (name) =>
      ctx.sources.filter(({ buffer }) => buffer.url.includes(`/${name}/`)).length;
    await play(0, 3);
    expect(getPlayed("water")).toBeGreaterThan(0);
    expect(getPlayed("ducks")).toBeGreaterThan(0);
    expect(getPlayed("wind")).toBe(0);
    isBad = false;
    await play(3, 10);
    expect(getPlayed("wind")).toBe(2);
  });
});

// An audio context whose clock stands still until a test moves it. sources: all that were started, with their parts.
function makeWatchedContext() {
  const sources = [];
  const gains = [];
  const makePart = (values = {}) => {
    const part = { ...values, to: null };
    part.connect = (to) => (part.to = to);
    return part;
  };
  const makeNumber = () => {
    const number = { value: 0, wanted: null };
    number.setTargetAtTime = (value) => (number.wanted = value);
    return number;
  };
  return {
    currentTime: 0,
    sources,
    gains,
    destination: makePart(),
    resume() {},
    suspend() {},
    createGain() {
      gains.push(makePart({ gain: makeNumber() }));
      return gains.at(-1);
    },
    createStereoPanner: () => makePart({ pan: makeNumber() }),
    createBiquadFilter: () => makePart({ frequency: makeNumber() }),
    createDynamicsCompressor: () => makePart({ ...COMPRESSOR }),
    createBufferSource() {
      const source = makePart({ playbackRate: makeNumber() });
      source.start = (at) => sources.push(Object.assign(source, { at }));
      return source;
    },
    decodeAudioData: async (url) => ({ url, duration: ROLL_SECONDS }),
  };
}

const ROLL_SECONDS = 11;
const COMPRESSOR = { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} };

describe("the thunder", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", async (url) => ({ ok: true, arrayBuffer: async () => url }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const getState = (strike, weather = { rain: 1, isStormy: true }) => ({
    time: 1000,
    clock: 13,
    weather: { ...CALM, ...weather },
    sky: { sunTimes: { sunrise: 4.5, sunset: 21.8 } },
    strike,
  });
  const INFO = { season: getSeason({ at: 1 }), hour: { night: 0 }, sounds: {} };
  const getThunders = ({ sources }) =>
    sources
      .filter(({ buffer }) => buffer.url.includes("/thunder/"))
      .map(({ at, buffer, to: dull }) => ({
        at,
        url: buffer.url,
        hertz: dull.frequency.value,
        volume: dull.to.gain.value,
        gain: dull.to.gain,
      }));

  // Runs a storm for some seconds. flashes: the seconds of its lightnings.
  async function listenToStorm({ seconds, flashes, ctx = makeWatchedContext() }) {
    const soundscape = makeSoundscape(ctx, ctx.destination);
    for (let at = 0; at < seconds; at += 0.1) {
      const seed = flashes.findLastIndex((flash) => at >= flash && at < flash + 0.3);
      soundscape.update(getState(seed < 0 ? null : { x: 320, seed }), INFO, at);
      await vi.advanceTimersByTimeAsync(1);
    }
    return { ctx, soundscape, thunders: getThunders(ctx) };
  }

  it("never sounds without a lightning", async () => {
    expect((await listenToStorm({ seconds: 60, flashes: [] })).thunders).toEqual([]);
  });

  it("comes some seconds after its lightning, and later, quieter and duller from far away", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const [near] = (await listenToStorm({ seconds: 30, flashes: [2] })).thunders;
    vi.spyOn(Math, "random").mockReturnValue(1 - 1e-9);
    const [far] = (await listenToStorm({ seconds: 30, flashes: [2] })).thunders;
    expect(near.at).toBeCloseTo(8, 0);
    expect(far.at).toBeCloseTo(17, 0);
    expect(far.volume).toBeLessThan(near.volume / 2);
    expect(far.hertz).toBeLessThan(near.hertz / 2);
  });

  it("is never two at once, and never the same roll twice in a row", async () => {
    const flashes = Array.from({ length: 80 }, (_, i) => 5 * i);
    const { thunders } = await listenToStorm({ seconds: 400, flashes });
    expect(thunders.length).toBeGreaterThan(10);
    expect(new Set(thunders.map(({ url }) => url)).size).toBe(4);
    thunders.slice(1).forEach(({ at, url }, i) => {
      expect(at - thunders[i].at).toBeGreaterThanOrEqual(ROLL_SECONDS);
      expect(url).not.toBe(thunders[i].url);
    });
  });

  it("does not come after the storm is gone", async () => {
    const { ctx, soundscape } = await listenToStorm({ seconds: 3, flashes: [2] });
    for (let at = 3; at < 30; at++) {
      soundscape.update(getState(null, {}), INFO, at);
    }
    expect(getThunders(ctx)).toEqual([]);
  });

  it("goes out with the sound, and the sound comes back softly without it", async () => {
    const ctx = makeWatchedContext();
    vi.stubGlobal("AudioContext", function () {
      return ctx;
    });
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.resetModules();
    const { playSound, setSoundOn } = await import("../src/painted/sound.js");
    const play = async (from, to, flash = null) => {
      for (ctx.currentTime = from; ctx.currentTime < to; ctx.currentTime += 0.1) {
        const isFlash = flash !== null && Math.abs(ctx.currentTime - flash) < 0.2;
        playSound(getState(isFlash ? { x: 320, seed: flash } : null), INFO);
        await vi.advanceTimersByTimeAsync(1);
      }
    };
    setSoundOn(true);
    const main = ctx.gains[0].gain;
    // The first thunder rolls when the sound goes off.
    await play(0, 9, 1);
    setSoundOn(false);
    expect(getThunders(ctx)).toHaveLength(1);
    expect(getThunders(ctx)[0].gain.wanted).toBe(0);
    expect(main.wanted).toBe(0);
    // The second one is still on its way when it goes off.
    setSoundOn(true);
    await play(20, 23, 21);
    setSoundOn(false);
    setSoundOn(true);
    await play(23, 60);
    expect(getThunders(ctx)).toHaveLength(1);
    // Never at once: the volume of all only glides.
    expect(main.value).toBe(0);
    expect(main.wanted).toBeGreaterThan(0);
  });
});

describe("the sound that the system stopped, like in a call", () => {
  afterEach(() => {
    vi.doUnmock("../src/painted/sound/soundscape.js");
    vi.unstubAllGlobals();
  });

  it("comes back by itself while its button is on, and not when it is off", async () => {
    const resume = vi.fn(async () => {});
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        currentTime = 0;
        resume = resume;
        createGain = () => ({ gain: { setTargetAtTime() {} } });
        createDynamicsCompressor() {
          const part = { connect: () => part };
          for (const name of ["threshold", "knee", "ratio", "attack", "release"]) {
            part[name] = {};
          }
          return part;
        }
        constructor() {
          audio = this;
        }
      },
    );
    let audio;
    vi.resetModules();
    vi.doMock("../src/painted/sound/soundscape.js", () => ({
      makeSoundscape: () => ({ update() {}, silence() {} }),
    }));
    const { playSound, setSoundOn } = await import("../src/painted/sound.js");
    // One drawn picture of a place.
    const drawPicture = async () => {
      playSound({ time: 0 }, {});
      await Promise.resolve();
    };
    setSoundOn(true);
    resume.mockClear();
    await drawPicture();
    expect(resume).not.toHaveBeenCalled();
    audio.state = "interrupted";
    // While the call lasts, the browser says no.
    resume.mockRejectedValueOnce(new DOMException("In a call", "InvalidStateError"));
    await drawPicture();
    await drawPicture();
    await drawPicture();
    expect(resume.mock.calls.length).toBeGreaterThan(1);
    setSoundOn(false);
    resume.mockClear();
    await drawPicture();
    expect(resume).not.toHaveBeenCalled();
  });
});
