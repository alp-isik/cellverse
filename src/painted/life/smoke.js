// Smoke from a chimney: puffs that rise, grow, get thin and go with the wind. Each puff follows from the clock alone.

import { LAYER, SMOKE_TONES, getNumber } from "../engine/numbers.js";
import { getRandom } from "../engine/math.js";

const EVERY_SECONDS = 0.55;
const LIFE_SECONDS = 15;

// place: the top of the chimney in units. amount: from 0 to 1. getWindAt(time): how strong it blows there.
export function drawSmoke(field, place, amount, time, getWindAt, unit, shift) {
  if (amount <= 0) {
    return;
  }
  // How far the wind has carried a puff that is so many seconds old: the sum of all the wind since then.
  const carried = [0];
  for (let second = 1; second <= LIFE_SECONDS + 1; second++) {
    carried.push(carried.at(-1) + getWindAt(time - second + 0.5));
  }
  const getCarried = (age) => {
    const second = Math.floor(age);
    return carried[second] + (carried[second + 1] - carried[second]) * (age - second);
  };
  const last = Math.floor(time / EVERY_SECONDS);
  const reach = 90;
  field.mark((place.x - 12) * unit + shift, (place.y - 60) * unit, (reach + 24) * unit, 64 * unit);
  for (let i = Math.ceil(LIFE_SECONDS / EVERY_SECONDS); i >= 0; i--) {
    const puff = last - i;
    if (getRandom(puff, 3) > amount) {
      continue;
    }
    const age = (time / EVERY_SECONDS - puff) * EVERY_SECONDS;
    const share = age / LIFE_SECONDS;
    if (share >= 1) {
      continue;
    }
    const rise = 34 * share ** 0.62;
    const drift = (age * 0.7 + 4.2 * getCarried(age)) * (0.35 + share);
    const x = (place.x + Math.min(reach, drift) + 1.6 * Math.sin(age * 0.8 + puff)) * unit + shift;
    const y = (place.y - rise + (getRandom(puff, 5) - 0.5) * 3) * unit;
    const radius = (0.9 + 5.4 * share) * unit;
    const tone = Math.floor((1 - share) * 0.99 * SMOKE_TONES * 0.8);
    for (let py = Math.floor(y - radius * 0.7); py <= y + radius * 0.7; py++) {
      for (let px = Math.floor(x - radius); px <= x + radius; px++) {
        const away = Math.hypot((px - x) / radius, (py - y) / (radius * 0.7));
        // Puffs lie over each other: where 2 meet, the smoke is thicker.
        if (away > 0.75 + 0.35 * getRandom(px, py + puff)) {
          continue;
        }
        const old = field.read(px, py);
        const isSmoke =
          old >= getNumber(LAYER.smoke, 0) && old < getNumber(LAYER.smoke, SMOKE_TONES);
        if (old !== 0 && !isSmoke) {
          continue;
        }
        const thick = isSmoke
          ? Math.min(SMOKE_TONES - 1, Math.max(tone, (old & 7) + (away < 0.5 ? 1 : 0)))
          : tone;
        field.put(px, py, getNumber(LAYER.smoke, thick), 1);
      }
    }
  }
}
