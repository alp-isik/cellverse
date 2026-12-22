// The sounds of water, wood, wind and thunder, worked out as lists of samples from -1 to 1. What lives is never made here:
// it sounds like a toy (see recordings.js). rate: samples a second. random: gives numbers from 0 to 1.

const TURN = 2 * Math.PI;

// Adds a small bubble of air to samples: water sounds like water because of them. Its tone rises while it comes up.
function addBubble(samples, rate, { at, hertz, seconds, volume }) {
  const start = Math.floor(at * rate);
  const length = Math.floor(seconds * 5 * rate);
  let phase = 0;
  for (let i = 0; i < length && start + i < samples.length; i++) {
    const time = i / rate;
    phase += (TURN * hertz * (1 + (0.5 * time) / seconds)) / rate;
    const attack = Math.min(1, time / 0.0025);
    samples[start + i] += volume * attack * Math.exp(-time / seconds) * Math.sin(phase);
  }
}

// Pink noise: as strong in the low tones as in the high ones, like wind. Its end runs softly into its start.
export function makeNoise(rate, seconds, random) {
  const samples = new Float32Array(rate * seconds);
  const b = [0, 0, 0];
  for (let i = 0; i < samples.length; i++) {
    const white = random() * 2 - 1;
    b[0] = 0.99765 * b[0] + white * 0.099046;
    b[1] = 0.963 * b[1] + white * 0.2965164;
    b[2] = 0.57 * b[2] + white * 1.0526913;
    samples[i] = (b[0] + b[1] + b[2] + white * 0.1848) * 0.12;
  }
  const seam = Math.floor(rate / 2);
  for (let i = 0; i < seam; i++) {
    const share = i / seam;
    samples[i] = samples[i] * share + samples[samples.length - seam + i] * (1 - share);
  }
  return samples;
}

// A small wave that laps against wood or stones: a soft rush that gets darker, and a few bubbles in it.
export function makeLap(rate, random) {
  const seconds = 0.9 + 0.5 * random();
  const samples = new Float32Array(Math.floor(rate * (seconds + 0.3)));
  let low = 0;
  let lower = 0;
  for (let i = 0; i < rate * seconds; i++) {
    const time = i / rate;
    const swell = Math.min(1, time / 0.13) * Math.exp(-time / (0.2 + 0.1 * seconds));
    // 2 soft filters, one after the other. They close while the wave goes back.
    const open = 0.03 + 0.09 * Math.exp(-time * 3.4);
    low += open * (random() * 2 - 1 - low);
    lower += open * 1.6 * (low - lower);
    samples[i] = 1.5 * swell * lower;
  }
  const bubbles = 3 + Math.floor(random() * 5);
  for (let i = 0; i < bubbles; i++) {
    addBubble(samples, rate, {
      at: 0.05 + 0.65 * seconds * random() ** 1.4,
      hertz: 380 + 760 * random() ** 1.5,
      seconds: 0.012 + 0.03 * random(),
      volume: 0.05 + 0.13 * random(),
    });
  }
  return samples;
}

// The hull touches the jetty: a dull tone of thick wood, never a hard click.
export function makeKnock(rate, random) {
  const samples = new Float32Array(Math.floor(rate * 0.5));
  const base = 104 + 34 * random();
  const tones = [
    { hertz: base, seconds: 0.075, volume: 0.55 },
    { hertz: base * 2.32, seconds: 0.04, volume: 0.24 },
    { hertz: base * 4.1, seconds: 0.017, volume: 0.1 },
  ];
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate;
    const attack = Math.min(1, time / 0.006);
    for (const { hertz, seconds, volume } of tones) {
      samples[i] += attack * volume * Math.exp(-time / seconds) * Math.sin(TURN * hertz * time);
    }
  }
  return samples;
}

// Rain on open water: many small bubbles, one for each drop. perSecond: how many drops are near enough to hear alone.
export function makeDrops(rate, seconds, perSecond, random) {
  const samples = new Float32Array(rate * seconds);
  for (let i = 0; i < perSecond * seconds; i++) {
    const near = random() ** 4;
    addBubble(samples, rate, {
      at: random() * (seconds - 0.1),
      hertz: 900 + 3300 * random() ** 1.6,
      seconds: 0.004 + 0.009 * random(),
      volume: 0.02 + 0.13 * near,
    });
  }
  return samples;
}

// Thunder: a dark noise that rolls. The nearer the lightning, the louder and brighter its first crack. near: from 0 to 1.
export function makeThunder(rate, near, random) {
  const seconds = 9;
  const samples = new Float32Array(rate * seconds);
  const rolls = Array.from({ length: 7 }, (_, i) => ({
    at: i === 0 ? 0 : 0.4 + 5 * random(),
    long: 0.5 + 1.3 * random(),
    volume: i === 0 ? 1 : 0.35 + 0.5 * random(),
  }));
  let low = 0;
  let lower = 0;
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate;
    const open = 0.008 + 0.05 * near * Math.exp(-time * 2.2);
    low += open * (random() * 2 - 1 - low);
    lower += open * 1.3 * (low - lower);
    const swell = rolls.reduce((sum, { at, long, volume }) => {
      const age = time - at;
      return age < 0 ? sum : sum + volume * Math.min(1, age / 0.09) * Math.exp(-age / long);
    }, 0);
    samples[i] = 7 * lower * swell * Math.min(1, (seconds - time) / 1.5);
  }
  return samples;
}
