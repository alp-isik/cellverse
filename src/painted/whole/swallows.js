// Swallows in fast bows after flies, near us and far away in turns.

import { getNoise } from "../engine/math.js";
import { getDepth } from "./floor.js";

const COUNT = 5;

// middle: the row that they fly around, and high: how far over and under it.
export function drawSwallows(stage, { middle, high }, { time, hour, weather }) {
  if (hour.night > 0.15 || weather.rain > 0.5 || weather.isStormy) {
    return;
  }
  const getPlace = (i, when) => ({
    x: 320 + 360 * Math.sin(when * (0.31 + 0.04 * i) + i * 1.9),
    y:
      middle +
      high * Math.sin(when * (0.47 + 0.05 * i) + i * 2.7) +
      30 * (getNoise(when / 2, i) - 0.5),
  });
  for (let i = 0; i < COUNT; i++) {
    const own = getPlace(i, time);
    const next = getPlace(i, time + 0.12);
    const side = next.x > own.x ? 1 : -1;
    const beats = getNoise(time * 0.9, 70 + i) > 0.42;
    const isUp = beats && Math.floor(time * 11 + i) % 2 === 0;
    const near = 0.5 + 0.5 * Math.sin(time * 0.23 + i * 1.3);
    stage.add({
      piece: isUp ? "swallowUp" : "swallowDown",
      x: own.x,
      foot: own.y,
      far: getDepth(9 - 7.6 * near),
      size: 0.42 + 0.55 * near,
      side,
      turn: Math.max(-0.6, Math.min(0.6, (next.y - own.y) * 0.14)) * side,
    });
  }
}
