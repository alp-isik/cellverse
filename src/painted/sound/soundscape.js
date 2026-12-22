// Puts the sounds of a place together in Web Audio: beds that never stop (wind, leaves, big water), loops of real recordings
// (a lake, rain, crickets), and small sounds on top with uneven gaps (the boat at the jetty, thunder, the animals). It gets
// the time of the audio clock with each step, so the same code also runs faster than the clock, to be measured
// (tools/sound/). A recording loads when it is first heard.

import { clamp, getNoise, step } from "../engine/math.js";
import { getWind } from "../engine/wind.js";
import { VOICES, getMoment, getRecordings } from "./recordings.js";
import { makeKnock, makeNoise, makeThunder } from "./synth.js";

const NOISE_SECONDS = 7;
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
// So many different knocks take turns, each a bit higher or lower than the last time.
const KNOCKS = 3;
// The thunder comes this many seconds after its lightning: far away, like the bolt in the picture.
const THUNDER_LATE = [1.6, 4.2];

// ctx: an audio context, also one that only works out the sound. output: where all goes. random: see synth.js.
export function makeSoundscape(ctx, output, random = Math.random) {
  const between = ([least, most]) => least + (most - least) * random();
  const makeBuffer = (...channels) => {
    const buffer = ctx.createBuffer(channels.length, channels[0].length, ctx.sampleRate);
    channels.forEach((samples, i) => buffer.copyToChannel(samples, i));
    return buffer;
  };
  const makeWide = (make) => makeBuffer(make(), make());
  const noise = makeWide(() => makeNoise(ctx.sampleRate, NOISE_SECONDS, random));
  const knocks = Array.from({ length: KNOCKS }, () =>
    makeBuffer(makeKnock(ctx.sampleRate, random)),
  );
  // All of them are wide, soft filters: a narrow one that moves gives noise a vowel, and it gurgles.
  const beds = {
    // Leaves: airy, with no hiss on top. Under it the air itself, low and dark.
    leaves: makeBed(noise, { frequency: 1500, q: 0.25, top: 4200 }),
    air: makeBed(noise, { frequency: 150, q: 0.4, top: 420 }),
    // Water that has no recording: surf, a fall, a stream, small waves at a quay.
    water: makeBed(noise, { frequency: 420, q: 0.25, top: 5000 }),
    deepWater: makeBed(noise, { frequency: 110, q: 0.5, top: 260 }),
    cicadas: makeCicadas(),
  };
  const loops = {};
  const voices = VOICES.map((voice) => ({
    ...voice,
    calls: null,
    last: -1,
    next: between([1, 6]),
  }));
  let nextKnock = 0;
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

  // top: over it the noise gets weaker twice as fast.
  function makeBed(buffer, { frequency, q, top }) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = NOISE_SECONDS - 0.5;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = top;
    soft.Q.value = -3;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(soft).connect(gain).connect(output);
    source.start(0, random() * (buffer.duration - 1));
    return { filter, gain };
  }

  // Many cicadas at once: a high, narrow hiss that rattles about 40 times a second.
  function makeCicadas() {
    const bed = makeBed(noise, { frequency: 5200, q: 7, top: 12000 });
    const rattle = ctx.createGain();
    rattle.gain.value = 0.55;
    const beat = ctx.createOscillator();
    beat.type = "triangle";
    beat.frequency.value = 41;
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    beat.connect(depth).connect(rattle.gain);
    beat.start();
    bed.gain.disconnect();
    bed.gain.connect(rattle).connect(output);
    return bed;
  }

  // Plays a sound once. pitch: 1 as it is.
  function play(buffer, at, { volume, pan = 0, pitch = 1 }) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(makePanner(pan)).connect(output);
    source.start(at);
  }

  function setBeds(at, { info, wind, quiet, water, isWater }) {
    const glide = (parameter, value, seconds) => parameter.setTargetAtTime(value, at, seconds);
    const { season, sounds = {} } = info;
    // Bare trees do not rustle.
    const leaves = (0.12 + 0.88 * (1 - season.fallen)) * (sounds.leaves ?? 1);
    glide(beds.leaves.gain.gain, (0.006 + 0.2 * wind ** 1.6) * leaves * quiet, 0.9);
    glide(beds.leaves.filter.frequency, 1300 + 700 * wind, 0.9);
    glide(beds.air.gain.gain, (0.02 + 0.3 * wind ** 1.3) * quiet, 0.9);
    glide(beds.water.gain.gain, isWater ? 1.2 * (water.volume ?? 0) : 0, 0.3);
    glide(beds.water.filter.frequency, water.hertz ?? 420, 0.7);
    // The deep rush of a big wave, or of a fall.
    glide(beds.deepWater.gain.gain, (water.deep ?? 0) * quiet, 0.3);
    glide(beds.cicadas.gain.gain, 0.16 * (sounds.cicadas ?? 0), 0.7);
  }

  function setLoops(at, { time, weather, quiet, water, isWater }) {
    // The waves come now from the left, now from the right.
    const shares = [0, 1].map((place) => 0.4 + 0.6 * step(getNoise(time / 11, place), 0.25, 0.75));
    // Rain drowns the small waves.
    const lake = isWater ? (water.lake ?? 0) * quiet * (1 - 0.75 * step(weather.rain, 0, 0.6)) : 0;
    setLoop("water", at, lake, { shares, speed: WATER_SPEED });
    // Drizzle is all single drops, and in heavy rain they run together.
    const heavy = step(weather.rain, 0.25, 0.8);
    const volume = 0.95 * Math.sqrt(weather.rain);
    setLoop("rain-light", at, volume * Math.sqrt(1 - heavy));
    setLoop("rain-heavy", at, volume * Math.sqrt(heavy));
  }

  // The boat touches the wood of the jetty.
  function playKnock(at, { wind, quiet }) {
    if (at < nextKnock) {
      return;
    }
    if (nextKnock > 0) {
      play(knocks[Math.floor(random() * KNOCKS)], at, {
        volume: (0.08 + 0.12 * random()) * (0.6 + wind) * quiet,
        pan: 0.3,
        pitch: 0.92 + 0.16 * random(),
      });
    }
    nextKnock = at + between([4, 15]) / (0.7 + 0.8 * wind);
  }

  function playThunder(at, strike) {
    const number = strike?.seed ?? null;
    if (number !== null && number !== lastStrike) {
      const near = random();
      const late = THUNDER_LATE[1] - (THUNDER_LATE[1] - THUNDER_LATE[0]) * near;
      const thunder = makeBuffer(makeThunder(ctx.sampleRate, near, random));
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
    // Only the lake park gives no list of its sounds. It has the boat and the animals.
    const isLakePark = info.sounds === undefined;
    const wind = getWind(250, time, weather.wind);
    // Snow swallows sound: first the flakes, then the white ground.
    const quiet = 1 - 0.65 * clamp(Math.max(season.snow * 1.6, weather.snow * 1.4));
    const isWater = season.ice < 0.5;
    const water = isLakePark ? { lake: 0.24 + 0.32 * wind } : (sounds.water ?? {});
    setBeds(at, { info, wind, quiet, water, isWater });
    setLoops(at, { time, weather, quiet, water, isWater });
    if (isLakePark && isWater) {
      playKnock(at, { wind, quiet });
    }
    playThunder(at, state.strike);
    const lives = ({ isEverywhere }) => !sounds.isSilentNight && (isLakePark || isEverywhere);
    playVoices(at, getMoment(state, info), hoot, lives);
  }

  function silence(at) {
    const gains = [...Object.values(beds).map(({ gain }) => gain), ...Object.values(loops).flat()];
    gains.forEach(({ gain }) => gain.setTargetAtTime(0, at, 0.4));
  }

  return { update, silence };
}
