// Puts the sounds of a place together in Web Audio: loops of real recordings (wind, water, rain, crickets), the calls of
// animals with uneven gaps, and thunder, which is made in code. What has no true sound stays silent. It gets the time of the
// audio clock with each step, so the same code also runs faster than the clock, to be measured (tools/sound/). A recording
// loads when it is first heard.

import { clamp, getNoise, step } from "../engine/math.js";
import { getWind } from "../engine/wind.js";
import { VOICES, getMoment, getRecordings } from "./recordings.js";
import { makeThunder } from "./synth.js";

// So many seconds of the circle stand before and after a loop in its file. The loop itself is a whole number of seconds
// (see tools/sound/make-recordings.py).
const LOOP_MARGIN = 0.25;
// A loop plays at 2 places at once, left and right, one of them a bit slower: together they never repeat.
const LOOP_PLACES = [
  { pan: -0.7, from: 0, speed: 1 },
  { pan: 0.7, from: 0.45, speed: 0.94 },
];
// The recorded waves are tiny. Slower, they are as big as the ones of the picture, and glug less.
const WATER_SPEED = 0.62;
// The thunder comes this many seconds after its lightning: far away, like the bolt in the picture.
const THUNDER_LATE = [1.6, 4.2];

// ctx: an audio context, also one that only works out the sound. output: where all goes. random: see synth.js.
export function makeSoundscape(ctx, output, random = Math.random) {
  const between = ([least, most]) => least + (most - least) * random();
  const loops = {};
  const voices = VOICES.map((voice) => ({
    ...voice,
    calls: null,
    last: -1,
    next: between([1, 6]),
  }));
  let lastStrike = null;

  // Gives null when it did not load: the place stays quiet there, and everything else sounds.
  async function readRecording(url) {
    try {
      const answer = await fetch(url);
      if (!answer.ok) {
        throw new Error(`The server answered ${answer.status}.`);
      }
      return await ctx.decodeAudioData(await answer.arrayBuffer());
    } catch (error) {
      console.warn(`The recording ${url} did not load. ${error.message}`);
      return null;
    }
  }

  function makePanner(pan) {
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    return side;
  }

  async function startLoop(name, loopSpeed) {
    const gains = LOOP_PLACES.map(({ pan }) => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(makePanner(pan)).connect(output);
      return gain;
    });
    loops[name] = gains;
    const buffer = await readRecording(getRecordings(name)[0]);
    if (buffer === null) {
      return;
    }
    // Rounded: an MP3 can come out a tiny bit longer or shorter.
    const seconds = Math.round(buffer.duration - 2 * LOOP_MARGIN);
    LOOP_PLACES.forEach(({ from, speed }, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = speed * loopSpeed;
      source.loop = true;
      source.loopStart = LOOP_MARGIN;
      source.loopEnd = LOOP_MARGIN + seconds;
      source.connect(gains[i]);
      source.start(0, LOOP_MARGIN + from * seconds);
    });
  }

  // How loud a loop is from now on, at each of its 2 places.
  function setLoop(name, at, volume, { shares = [1, 1], speed = 1 } = {}) {
    if (loops[name] === undefined) {
      if (volume < 0.001) {
        return;
      }
      startLoop(name, speed);
    }
    loops[name].forEach(({ gain }, i) => gain.setTargetAtTime(volume * shares[i], at, 0.8));
  }

  function play(buffer, at, { volume, pan }) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(makePanner(pan)).connect(output);
    source.start(at);
  }

  function setLake(at, { time, lake, rain, quiet }) {
    // The waves come now from the left, now from the right.
    const shares = [0, 1].map((place) => 0.4 + 0.6 * step(getNoise(time / 11, place), 0.25, 0.75));
    // Rain drowns the small waves.
    const volume = lake * quiet * (1 - 0.75 * step(rain, 0, 0.6));
    setLoop("water", at, volume, { shares, speed: WATER_SPEED });
  }

  function setRain(at, rain) {
    // Drizzle is all single drops, and in heavy rain they run together.
    const heavy = step(rain, 0.25, 0.8);
    const volume = 0.95 * Math.sqrt(rain);
    setLoop("rain-light", at, volume * Math.sqrt(1 - heavy));
    setLoop("rain-heavy", at, volume * Math.sqrt(heavy));
  }

  function playThunder(at, strike) {
    const number = strike?.seed ?? null;
    if (number !== null && number !== lastStrike) {
      const near = random();
      const late = THUNDER_LATE[1] - (THUNDER_LATE[1] - THUNDER_LATE[0]) * near;
      const samples = makeThunder(ctx.sampleRate, near, random);
      const thunder = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      thunder.copyToChannel(samples, 0);
      play(thunder, at + late, { volume: 0.35 + 0.4 * near, pan: (strike.x - 320) / 500 });
    }
    lastStrike = number;
  }

  async function readCalls(voice) {
    voice.calls = [];
    const buffers = await Promise.all(getRecordings(voice.name).map(readRecording));
    voice.calls = buffers.filter((buffer) => buffer !== null);
  }

  // lives: says if a voice lives in this view at all.
  function playVoices(at, moment, hoot, lives) {
    for (const voice of voices) {
      const share = lives(voice) ? clamp(voice.getShare(moment)) : 0;
      if (voice.gap === undefined) {
        setLoop(voice.name, at, voice.volume * share);
        continue;
      }
      if (voice.calls === null && share > 0) {
        readCalls(voice);
      }
      // The owl calls when the one in the picture opens its beak.
      const isCalled = voice.name !== "owl" || hoot === undefined || (hoot !== null && hoot < 0.5);
      if (at < voice.next || !isCalled || !voice.calls?.length) {
        continue;
      }
      let seconds = 0;
      if (random() < share) {
        // Never the same call twice in a row.
        const others = voice.calls.length - 1;
        voice.last = (voice.last + 1 + Math.floor(random() * others)) % voice.calls.length;
        const call = voice.calls[voice.last];
        play(call, at, { volume: voice.volume * (0.7 + 0.3 * random()), pan: voice.pan });
        seconds = call.duration;
      }
      voice.next = at + seconds + between(voice.gap);
    }
  }

  // One step at a time of the audio clock. state and info: see playSound in sound.js. hoot: the seconds since the owl of the
  // picture began to call, null when it is quiet, and left out when nobody sees one.
  function update(state, info, at, hoot) {
    const { time, weather } = state;
    const { season, sounds = {} } = info;
    // Only the lake park gives no list of its sounds. It has the animals.
    const isLakePark = info.sounds === undefined;
    const wind = getWind(250, time, weather.wind);
    // Snow swallows sound: first the flakes, then the white ground.
    const quiet = 1 - 0.65 * clamp(Math.max(season.snow * 1.6, weather.snow * 1.4));
    const { leaves = isLakePark ? 1 : 0, surf = 0, waterfall = 0 } = sounds;
    // Under the ice the lake of the park is still.
    const parkLake = season.ice < 0.5 ? 0.24 + 0.32 * wind : 0;
    const lake = isLakePark ? parkLake : (sounds.lake ?? 0);
    // Bare trees hardly rustle.
    const rustle = leaves * (0.25 + 0.75 * (1 - season.fallen));
    setLoop("wind", at, (0.06 + 0.6 * wind ** 1.4) * rustle * quiet);
    setLoop("surf", at, surf * quiet);
    setLoop("waterfall", at, waterfall * quiet);
    setLake(at, { time, lake, rain: weather.rain, quiet });
    setRain(at, weather.rain);
    playThunder(at, state.strike);
    const lives = ({ isEverywhere }) => !sounds.isSilentNight && (isLakePark || isEverywhere);
    playVoices(at, getMoment(state, info), hoot, lives);
  }

  function silence(at) {
    const gains = Object.values(loops).flat();
    gains.forEach(({ gain }) => gain.setTargetAtTime(0, at, 0.4));
  }

  return { update, silence };
}
