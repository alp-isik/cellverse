// Thunder, the one sound that is made in code, as a list of samples from -1 to 1. rate: samples a second. random: gives
// numbers from 0 to 1.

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
