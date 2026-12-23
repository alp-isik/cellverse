// Dry earth and sand in the air: behind feet and wheels, and as a small whirl that walks over the land. floor: see
// standing.js.

import { clamp } from "../engine/math.js";
import { MODE } from "./kinds.js";

const DEVIL_SECONDS = 46;

// A trail behind something that goes to the side. amount: how much it stirs up. dry: how loose the ground is. seconds:
// how long it has been on its way. brown: 0 for snow.
export function drawTrail(
  stage,
  floor,
  { x, foot, side, amount, dry, seconds, brown = 1 },
  { windSide = 1, getWind },
) {
  const meter = floor.getMeter(foot);
  for (let i = 0; i < 5; i++) {
    const age = (seconds * 0.9 + i / 5) % 1;
    stage.add({
      piece: i % 2 === 0 ? "cloudSoft" : "cloudRagged",
      x: x - side * (4 + 2.4 * meter * age * amount) + 14 * windSide * getWind(x) * age,
      foot: foot + 0.8 - 0.35 * meter * age,
      far: floor.getFar(foot) - 0.004,
      mode: MODE.smoke,
      size: (0.05 + 0.16 * age) * (0.7 + 0.6 * amount),
      alpha: 0.42 * amount * dry * (1 - age) * Math.min(1, age * 6),
      snow: brown,
    });
  }
}

// x: where it starts. It lasts DEVIL_SECONDS and goes with the wind.
export function drawDustDevil(stage, floor, { x: start, foot, seconds }, now) {
  const { time, windSide = 1, getCarry } = now;
  const meter = floor.getMeter(foot);
  const x = start + 2 * windSide * seconds + 5 * getCarry(300, time - seconds);
  const alpha = clamp(Math.min(seconds, DEVIL_SECONDS - seconds) / 5);
  for (let i = 0; i < 22; i++) {
    const share = i / 21;
    const turn = seconds * 5 + i * 1.3;
    const wide = (0.2 + 1.2 * share * share) * meter;
    stage.add({
      piece: i % 3 === 0 ? "cloudRagged" : "cloudSoft",
      x: x + wide * Math.sin(turn) + 9 * Math.sin(seconds * 0.7 + share * 2.4) * share,
      foot: foot - share * 5.2 * meter,
      far: floor.getFar(foot),
      mode: MODE.smoke,
      size: 0.05 + 0.13 * share + 0.03 * (1 + Math.cos(turn)),
      alpha: 0.34 * alpha * (1 - 0.75 * share),
      snow: 1,
    });
  }
}
