// The sound of the place, made in code (Web Audio). One soft bed never stops: water at the shore, and wind that gets
// louder in the same moment as the gust in the trees. On top come small sounds with uneven gaps: crickets and an owl by
// night, and rain. Snow makes everything quiet. Birds, ducks and frogs need real recordings: made here they sound like
// a toy. It is off until somebody turns it on.

import { clamp, getRandom } from "./engine/math.js";
import { getHoot } from "./life/critters.js";
import { getWind } from "./engine/wind.js";

const VOLUME = 0.5;
const FADE_SECONDS = 1.6;

let audio = null;
let main = null;
let beds = {};
let isOn = false;
let noise = null;
// When each small sound may come again, in seconds of the audio clock.
const next = { cricket: 0, owl: 0 };

function start() {
  audio = new AudioContext();
  main = audio.createGain();
  main.gain.value = 0;
  // A soft limit, so many sounds at once never get harsh.
  const limit = audio.createDynamicsCompressor();
  main.connect(limit).connect(audio.destination);
  noise = makeNoise();
  beds = {
    // Leaves: high and airy. Under it a low rush.
    leaves: makeBed({ type: "bandpass", frequency: 2600, q: 0.35 }),
    rush: makeBed({ type: "lowpass", frequency: 420, q: 0.2 }),
    water: makeBed({ type: "bandpass", frequency: 620, q: 0.7 }),
    deepWater: makeBed({ type: "lowpass", frequency: 190, q: 0.5 }),
    rain: makeBed({ type: "highpass", frequency: 1500, q: 0.1 }),
    rainLow: makeBed({ type: "bandpass", frequency: 480, q: 0.4 }),
    cicadas: makeCicadas(),
  };
}

// Many cicadas at once: a high, narrow hiss that rattles about 40 times a second.
function makeCicadas() {
  const bed = makeBed({ type: "bandpass", frequency: 5200, q: 7 });
  const rattle = audio.createGain();
  rattle.gain.value = 0.55;
  const beat = audio.createOscillator();
  beat.type = "triangle";
  beat.frequency.value = 41;
  const depth = audio.createGain();
  depth.gain.value = 0.45;
  beat.connect(depth).connect(rattle.gain);
  beat.start();
  bed.gain.disconnect();
  bed.gain.connect(rattle).connect(main);
  return bed;
}

// 7 seconds of pink noise: closer to wind and water than white noise. Its end runs softly into its start.
function makeNoise() {
  const rate = audio.sampleRate;
  const length = rate * 7;
  const buffer = audio.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const b = [0, 0, 0];
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b[0] = 0.99765 * b[0] + white * 0.099046;
      b[1] = 0.963 * b[1] + white * 0.2965164;
      b[2] = 0.57 * b[2] + white * 1.0526913;
      data[i] = (b[0] + b[1] + b[2] + white * 0.1848) * 0.12;
    }
    const seam = rate / 2;
    for (let i = 0; i < seam; i++) {
      data[i] = data[i] * (i / seam) + data[length - seam + i] * (1 - i / seam);
    }
  }
  return buffer;
}

function makeBed({ type, frequency, q }) {
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.loopEnd = 6.5;
  const filter = audio.createBiquadFilter();
  Object.assign(filter, { type });
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = audio.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(main);
  source.start(0, Math.random() * 6);
  return { filter, gain };
}

const glide = (parameter, value, seconds = 0.4) =>
  parameter.setTargetAtTime(value, audio.currentTime, seconds);

// A tone with a soft start and end: path is a list of [seconds, hertz].
function playTone(path, { volume, type = "sine", pan = 0, start = 0, attack = 0.02 }) {
  const at = audio.currentTime + start;
  const end = path.at(-1)[0];
  const tone = audio.createOscillator();
  tone.type = type;
  tone.frequency.setValueAtTime(path[0][1], at);
  for (const [seconds, hertz] of path.slice(1)) {
    tone.frequency.linearRampToValueAtTime(hertz, at + seconds);
  }
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, end / 3));
  gain.gain.setValueAtTime(volume, at + end * 0.6);
  gain.gain.linearRampToValueAtTime(0, at + end);
  const side = audio.createStereoPanner();
  side.pan.value = pan;
  tone.connect(gain).connect(side).connect(main);
  tone.start(at);
  tone.stop(at + end + 0.05);
}

// A chirp is 3 to 6 short clicks close together.
function playCricket(volume) {
  const hertz = 4500 + Math.random() * 300;
  const pan = Math.random() * 1.8 - 0.9;
  const clicks = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < clicks; i++) {
    playTone(
      [
        [0, hertz],
        [0.024, hertz],
      ],
      { volume, pan, start: i * 0.05, attack: 0.005 },
    );
  }
}

// A tawny owl: one long note, a wait, then a note that trembles.
function playOwl(volume) {
  playTone(
    [
      [0, 720],
      [0.18, 800],
      [0.75, 770],
    ],
    { volume, pan: 0.6, attack: 0.09 },
  );
  const tremble = Array.from({ length: 22 }, (_, i) => [
    i * 0.055,
    780 + (i % 2 ? 26 : -26) - i * 2,
  ]);
  playTone(
    [
      [0, 760],
      [0.12, 800],
    ],
    { volume: volume * 0.4, pan: 0.6, start: 2.6, attack: 0.03 },
  );
  playTone(tremble, { volume, pan: 0.6, start: 3.1, attack: 0.16 });
}

export function isSoundOn() {
  return isOn;
}

export function setSoundOn(value) {
  isOn = value;
  if (value && audio === null) {
    start();
  }
  if (audio === null) {
    return;
  }
  audio.resume();
  glide(main.gain, value ? VOLUME : 0, FADE_SECONDS / 3);
  if (!value) {
    setTimeout(() => !isOn && audio.suspend(), FADE_SECONDS * 1500);
  }
}

// Follows the picture: the same wind as the leaves, the same rain, the same night. state and info: what the painted view
// shows (see painted-state.js and draw in engine/scene.js). info.sounds: how its water sounds now, { volume, hertz,
// deep }, leaves: how many of them rustle there, and cicadas: how loud they sing.
// isSilentNight: no crickets and no owl live there. Without it, it sounds like the lake. A
// drawn scene and the globe are quiet: state is null.
export function playSound(state, info = null) {
  if (!isOn || audio === null) {
    return;
  }
  if (state === null) {
    for (const { gain } of Object.values(beds)) {
      glide(gain.gain, 0);
    }
    return;
  }
  // A new season is on its way: the sound goes on as it is.
  if (info === null) {
    return;
  }
  const { time, weather } = state;
  const { season, hour } = info;
  const wind = getWind(250, time, weather.wind);
  // Bare trees do not rustle, and snow swallows sound.
  const leaves = (0.15 + 0.85 * (1 - season.fallen)) * (info.sounds?.leaves ?? 1);
  const quiet = season.snow > 0.3 || weather.snow > 0.3 ? 0.45 : 1;
  const isFrozen = season.ice > 0.5;
  glide(beds.leaves.gain.gain, (0.015 + 0.42 * wind ** 1.4) * leaves * quiet);
  glide(beds.leaves.filter.frequency, 2000 + 1800 * wind);
  glide(beds.rush.gain.gain, (0.04 + 0.4 * wind) * quiet);
  const water = info.sounds?.water ?? getLakeWater(time, wind);
  glide(beds.water.gain.gain, isFrozen ? 0 : water.volume, 0.16);
  glide(beds.water.filter.frequency, water.hertz, 0.16);
  // The deep rush of a big wave, or of a fall.
  glide(beds.deepWater.gain.gain, (water.deep ?? 0) * quiet, 0.2);
  glide(beds.rain.gain.gain, 0.3 * weather.rain);
  glide(beds.rainLow.gain.gain, 0.34 * weather.rain);
  glide(beds.cicadas.gain.gain, 0.16 * (info.sounds?.cicadas ?? 0), 0.7);
  if (!info.sounds?.isSilentNight) {
    playSmall({ time, hour, weather, isWarm: season.isWarm });
  }
}

// Small waves that come and go at the shore, never in the same beat.
function getLakeWater(time, wind) {
  const wave =
    0.5 +
    0.28 * Math.sin(time * 1.3) +
    0.22 * Math.sin(time * 0.77 + 2) +
    0.2 * Math.sin(time * 2.9 + 1);
  return { volume: (0.05 + 0.13 * clamp(wave)) * (0.8 + wind), hertz: 480 + 420 * clamp(wave) };
}

function playSmall({ time, hour, weather, isWarm }) {
  const now = audio.currentTime;
  const isRough = weather.rain > 0.3 || weather.snow > 0.3;
  const gap = (least, most) => now + least + (most - least) * getRandom(Math.floor(now * 1000), 7);
  if (now > next.cricket) {
    if (hour.night > 0.4 && isWarm && !isRough) {
      playCricket(0.012);
    }
    next.cricket = gap(0.25, 0.8);
  }
  // The owl of the picture: its sound starts with its first hoot.
  const hoot = hour.night > 0.6 && !isRough ? getHoot(time) : null;
  if (hoot !== null && hoot < 0.5 && now > next.owl) {
    playOwl(0.05);
    next.owl = now + 6;
  }
}
