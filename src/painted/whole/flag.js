// A flag on its pole, in the wind: thin slices of the painted one go up and down, one after the other, more at its loose end.

const SLICES = 9;

// piece: the painted flag, that hangs on its left edge. x, y: the top of the pole. size: how big it is.
export function drawFlag(stage, { piece, x, y, far, size }, now) {
  const { time, weather, getWind, windSide = 1 } = now;
  const wind = Math.min(1.4, getWind(x) + 0.35 * weather.wind);
  // Without wind it hangs down along its pole.
  const wide = (0.42 + 0.36 * Math.min(1, wind * 1.5)) / 0.62;
  const { units } = stage.pieces[piece];
  const share = size / 0.62;
  // A slow and a fast wave have one speed each, and a gust brings more of the fast one. One wave that gets faster in a gust
  // would jump.
  const fast = Math.min(1, wind);
  for (let i = 0; i < SLICES; i++) {
    const out = (i + 0.5) / SLICES;
    const getWave = (speed) => Math.sin(out * 5.4 - time * speed);
    const wave = ((1 - fast) * getWave(3.4) + fast * getWave(7)) * out;
    const sinks = (1 - Math.min(1, wind * 1.6)) * 5 * out * out;
    stage.add({
      piece,
      x,
      foot: y + share + units * size + (wave * (0.5 + 0.7 * wind) + sinks) * share,
      far,
      size,
      wide,
      side: windSide,
      part: [i / SLICES, (i + 1.15) / SLICES],
    });
  }
}
