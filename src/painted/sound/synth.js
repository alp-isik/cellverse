// The sounds that are made in code, as lists of samples from -1 to 1: the noise under wind and big water, wood, and thunder.
// What has a recording is never made here (see recordings.js). rate: samples a second. random: gives numbers from 0 to 1.

const TURN = 2 * Math.PI;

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
    // The two are different noise, so their powers add up, not their heights.
    const turn = ((i / seam) * Math.PI) / 2;
    samples[i] = samples[i] * Math.sin(turn) + samples[samples.length - seam + i] * Math.cos(turn);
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
