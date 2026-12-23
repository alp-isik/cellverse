// The numbers of a lake: painted ripples whose colors go round (color cycling), and in winter the ice that grows from
// both shores. The screen makes the rest: the mirror of the far land, the flow, the light and the rings (shaders.js).

import {
  CYCLE,
  FAMILY,
  ICE_TONES,
  LAYER,
  LAYER_SIZE,
  TONES,
  WATER_BANDS,
  getNumber,
} from "./numbers.js";
import { clamp, getDither, getNoise, getRandom } from "../engine/math.js";

// piece: the painted ripples, 6 tones. top and bottom: the rows of the lake, in units.
export function makeWater(piece, top, bottom, unit) {
  const height = (bottom - top) * unit;
  const { width, spare } = piece;
  const tones = makeTones();
  const phases = makePhases();
  const numbers = new Uint16Array(tones.length);
  const waterNumbers = new Uint16Array(tones.length);
  const iceNumbers = new Uint16Array(tones.length);
  const iceTimes = new Float32Array(tones.length);
  tones.forEach((tone, i) => {
    const x = (i % width) - spare;
    const row = Math.floor(i / width);
    const down = row / unit;
    const near = row / height;
    const dither = getDither(x, row);
    const band = Math.min(
      WATER_BANDS - 1,
      Math.floor(near * (WATER_BANDS - 1) + 0.25 + dither / 2),
    );
    const color = (band * TONES + tone) * CYCLE + phases[i];
    // Far away the lake is a mirror. Closer to us more of its own blue shows. The family says how much.
    const level = Math.floor(down / 34 + 0.25 + dither * 0.4 + (tone === 3 ? 1 : 0));
    const mirror = tone < 4 && level < 3 ? FAMILY.reflection + level : 0;
    waterNumbers[i] = getNumber(LAYER.water, color, mirror);
    iceTimes[i] = getIceTime(x / unit, down);
    iceNumbers[i] =
      LAYER.ice * LAYER_SIZE +
      getIceTone(x / unit, down, tone) +
      ICE_TONES * Math.min(3, Math.floor(near * 4));
  });

  function makeTones() {
    const result = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      // The painting is a few rows shorter than the lake: rows near the shore come twice.
      const row = Math.min(y, 2 * piece.height - y - 1);
      for (let x = 0; x < width; x++) {
        result[y * width + x] = Math.max(0, piece.colors[row * width + x] - 1);
      }
    }
    return result;
  }

  // Which step of the cycle each pixel starts at. One painted ripple is one run of pixels: it has one start, and the
  // light runs slowly along it. Two rows of the same ripple share it.
  function makePhases() {
    const result = new Uint8Array(tones.length);
    const starts = new Float32Array(tones.length);
    for (let y = 0; y < height; y++) {
      let start = 0;
      for (let column = 0; column < width; column++) {
        const i = y * width + column;
        const x = column - spare;
        if (column === 0 || tones[i] !== tones[i - 1]) {
          start = getRandom(x, y) * CYCLE;
          if (y > 0 && tones[i - width] === tones[i]) {
            start = starts[i - width];
          }
        }
        starts[i] = start;
        result[i] = Math.floor(start + (x * 0.12) / unit + 2 * CYCLE) % CYCLE;
      }
    }
    return result;
  }

  // Ice comes from the shores. The middle of the lake freezes last. Its edge is long tongues, not a line.
  function getIceTime(x, down) {
    const rows = bottom - top;
    const shore = Math.min(down * 1.7, rows - down) / (rows * 0.62);
    const tongue = getNoise(x / 46, down / 5) * 0.6 + getNoise(x / 15 + 9, down / 2) * 0.4;
    return Math.max(0.01, clamp(shore) * 0.72 + tongue * 0.34 - 0.06);
  }

  // Tones 0 to 3 are bare ice from dark to light, 4 to 7 the snow that the wind left on it in flat streaks.
  function getIceTone(x, down, tone) {
    const near = 0.6 + down / (bottom - top);
    const drift =
      getNoise(x / (30 * near), down / (2.6 * near)) * 0.65 +
      getNoise(x / (9 * near) + 30, down / near) * 0.35;
    if (drift > 0.5) {
      return Math.min(7, 4 + Math.floor((drift - 0.5) * 11 + getRandom(x, down) * 0.9));
    }
    // A crack now and then: thin and light.
    const crack = Math.abs(getNoise(x / 38 + 7, down / 11) - 0.5) < 0.012 / unit;
    return crack ? 3 : Math.min(2, Math.floor((0.5 - drift) * 4 + (tone > 3 ? 1 : 0)));
  }

  function dress(season) {
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = iceTimes[i] < season.ice ? iceNumbers[i] : waterNumbers[i];
    }
  }

  return { numbers, dress, width, height, spare, top: top * unit };
}
