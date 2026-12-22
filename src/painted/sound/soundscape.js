// Puts the sounds of a place together in Web Audio: beds that never stop (wind, leaves, rain), small sounds on top with
// uneven gaps (a wave that laps, the boat at the jetty, thunder), and the recordings of what lives there. It gets the time
// of the audio clock with each step, so the same code also runs faster than the clock, to be measured (tools/sound/).

import { clamp } from "../engine/math.js";
import { getWind } from "../engine/wind.js";
import { VOICES, getMoment, getRecording } from "./recordings.js";
import { makeDrops, makeKnock, makeLap, makeNoise, makeThunder } from "./synth.js";

const NOISE_SECONDS = 7;
const DROP_SECONDS = 6;
// So many different waves and knocks take turns, each a bit higher or lower than the last time.
const LAPS = 6;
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
  const drops = makeWide(() => makeDrops(ctx.sampleRate, DROP_SECONDS, 90, random));
  const laps = Array.from({ length: LAPS }, () => makeBuffer(makeLap(ctx.sampleRate, random)));
  const knocks = Array.from({ length: KNOCKS }, () =>
    makeBuffer(makeKnock(ctx.sampleRate, random)),
  );
  const beds = {
    // Leaves: high and airy. Under it the air itself, low and dark.
    leaves: makeBed(noise, { type: "bandpass", frequency: 2600, q: 0.35 }),
    air: makeBed(noise, { type: "lowpass", frequency: 260, q: 0.2 }),
    // Many small waves far out on the water.
    water: makeBed(noise, { type: "bandpass", frequency: 420, q: 0.9 }),
    deepWater: makeBed(noise, { type: "lowpass", frequency: 190, q: 0.5 }),
    rain: makeBed(noise, { type: "highpass", frequency: 2400, q: 0.1 }),
    rainLow: makeBed(noise, { type: "bandpass", frequency: 700, q: 0.3 }),
    drops: makeBed(drops, { type: "lowpass", frequency: 6000, q: 0.1 }),
    cicadas: makeCicadas(),
  };
  const voices = VOICES.filter(({ name }) => getRecording(name) !== null).map((voice) => ({
    ...voice,
    buffer: null,
    next: between([1, 6]),
  }));
  voices.forEach(readVoice);
  const next = { lap: 0, knock: 0, cricket: 0 };
  let lastStrike = null;

  async function readVoice(voice) {
    try {
      const answer = await fetch(getRecording(voice.name));
      voice.buffer = await ctx.decodeAudioData(await answer.arrayBuffer());
      if (voice.long === undefined) {
        beds[voice.name] = makeBed(voice.buffer, { type: "highpass", frequency: 60, q: 0.1 });
      }
    } catch (error) {
      // The place stays quiet there, and everything else sounds.
      console.warn(`The recording "${voice.name}" did not load. ${error.message}`);
    }
  }

  function makeBed(buffer, { type, frequency, q }) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = buffer === noise ? NOISE_SECONDS - 0.5 : buffer.duration;
    const filter = ctx.createBiquadFilter();
    Object.assign(filter, { type });
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(output);
    source.start(0, random() * (buffer.duration - 1));
    return { filter, gain };
  }

  // Many cicadas at once: a high, narrow hiss that rattles about 40 times a second.
  function makeCicadas() {
    const bed = makeBed(noise, { type: "bandpass", frequency: 5200, q: 7 });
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

  // Plays a piece of a sound once. pitch: 1 as it is. from and long: the part of it, in seconds, with soft ends.
  function play(buffer, at, { volume, pan = 0, pitch = 1, from = 0, long }) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    const gain = ctx.createGain();
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    source.connect(gain).connect(side).connect(output);
    if (long === undefined) {
      gain.gain.value = volume;
      source.start(at, from);
      return;
    }
    const soft = Math.min(0.8, long / 4);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + soft);
    gain.gain.setValueAtTime(volume, at + long - soft);
    gain.gain.linearRampToValueAtTime(0, at + long);
    source.start(at, from, long);
  }

  function setBeds(at, { weather, info, wind, quiet, water, isWater }) {
    const glide = (parameter, value, seconds = 0.4) =>
      parameter.setTargetAtTime(value, at, seconds);
    const { season, sounds = {} } = info;
    // Bare trees do not rustle.
    const leaves = (0.12 + 0.88 * (1 - season.fallen)) * (sounds.leaves ?? 1);
    glide(beds.leaves.gain.gain, (0.006 + 0.3 * wind ** 1.6) * leaves * quiet);
    glide(beds.leaves.filter.frequency, 1900 + 1700 * wind);
    glide(beds.air.gain.gain, (0.02 + 0.3 * wind ** 1.3) * quiet);
    glide(beds.water.gain.gain, isWater ? water.volume : 0, 0.16);
    glide(beds.water.filter.frequency, water.hertz, 0.16);
    // The deep rush of a big wave, or of a fall.
    glide(beds.deepWater.gain.gain, (water.deep ?? 0) * quiet, 0.2);
    glide(beds.rain.gain.gain, 0.1 * weather.rain);
    glide(beds.rainLow.gain.gain, 0.2 * weather.rain);
    glide(beds.drops.gain.gain, isWater ? 1.7 * weather.rain : 0.25 * weather.rain);
    glide(beds.cicadas.gain.gain, 0.16 * (sounds.cicadas ?? 0), 0.7);
  }

  // The waves at the jetty and at the stones of the shore, and the boat that touches the wood.
  function playLake(at, { wind, quiet }) {
    if (at >= next.lap) {
      play(laps[Math.floor(random() * LAPS)], at, {
        volume: (0.32 + 0.4 * random()) * (0.7 + 0.7 * wind) * quiet,
        pan: random() < 0.6 ? 0.35 : -0.5,
        pitch: 0.82 + 0.36 * random(),
      });
      next.lap = at + between([0.55, 2.3]) / (0.75 + 0.6 * wind);
    }
    if (at >= next.knock) {
      if (next.knock > 0) {
        const knock = { volume: (0.08 + 0.12 * random()) * (0.6 + wind) * quiet, pan: 0.3 };
        play(knocks[Math.floor(random() * KNOCKS)], at, {
          ...knock,
          pitch: 0.92 + 0.16 * random(),
        });
      }
      next.knock = at + between([4, 15]) / (0.7 + 0.8 * wind);
    }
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

  function playVoices(at, moment, hoot) {
    for (const voice of voices) {
      if (voice.buffer === null) {
        continue;
      }
      const share = clamp(voice.getShare(moment));
      if (voice.long === undefined) {
        beds[voice.name].gain.gain.setTargetAtTime(voice.volume * share, at, 1.2);
        continue;
      }
      // The owl calls when the one in the picture opens its beak.
      const isCalled = voice.name !== "owl" || hoot === undefined || (hoot !== null && hoot < 0.5);
      if (at < voice.next || !isCalled) {
        continue;
      }
      const long = Math.min(between(voice.long), voice.buffer.duration);
      if (random() < share) {
        const from = random() * (voice.buffer.duration - long);
        const volume = voice.volume * (0.7 + 0.3 * random());
        play(voice.buffer, at, { volume, pan: voice.pan, from, long });
      }
      voice.next = at + long + between(voice.gap);
    }
  }

  // A chirp is 3 to 6 short clicks close together: a stand-in until there is a recording of crickets.
  function playCrickets(at, moment) {
    const isRecorded = voices.some(({ name }) => name === "crickets");
    if (at < next.cricket || isRecorded) {
      return;
    }
    if (moment.night > 0.4 && moment.isWarm && moment.calm > 0.5) {
      const hertz = 4500 + 300 * random();
      const pan = 1.8 * random() - 0.9;
      for (let click = 0; click < 3 + Math.floor(4 * random()); click++) {
        playClick(at + click * 0.05, hertz, pan);
      }
    }
    next.cricket = at + between([0.25, 0.8]);
  }

  function playClick(at, hertz, pan) {
    const tone = ctx.createOscillator();
    tone.frequency.value = hertz;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.012, at + 0.005);
    gain.gain.linearRampToValueAtTime(0, at + 0.024);
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    tone.connect(gain).connect(side).connect(output);
    tone.start(at);
    tone.stop(at + 0.03);
  }

  // One step at a time of the audio clock. state and info: see playSound in sound.js. hoot: the seconds since the owl of the
  // picture began to call, null when it is quiet, and left out when nobody sees one.
  function update(state, info, at, hoot) {
    const { time, weather } = state;
    const { season, sounds = {} } = info;
    const wind = getWind(250, time, weather.wind);
    // Snow swallows sound: first the flakes, then the white ground.
    const quiet = 1 - 0.65 * clamp(Math.max(season.snow * 1.6, weather.snow * 1.4));
    const isWater = season.ice < 0.5;
    const isLake = sounds.water === undefined;
    const water = sounds.water ?? { volume: 0.012 + 0.03 * wind, hertz: 380 + 160 * wind };
    setBeds(at, { weather, info, wind, quiet, water, isWater });
    if (isLake && isWater) {
      playLake(at, { wind, quiet });
    }
    playThunder(at, state.strike);
    if (!sounds.isSilentNight) {
      const moment = getMoment(state, info);
      playCrickets(at, moment);
      if (isLake) {
        playVoices(at, moment, hoot);
      }
    }
  }

  function silence(at) {
    Object.values(beds).forEach(({ gain }) => gain.gain.setTargetAtTime(0, at, 0.4));
  }

  return { update, silence };
}
