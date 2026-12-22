// The wind of the painted views, and what it carries.

import { describe, expect, it } from "vitest";
import { getCarry, getWind } from "../src/painted/engine/wind.js";
import { drawLeaves } from "../src/painted/whole/leaves.js";
import { drawSmoke } from "../src/painted/whole/smoke.js";

const START = 5000;
const STRENGTH = 1.2;

// What a part of a view draws at a time.
function look(draw, time) {
  const list = [];
  const stage = { add: (sprite) => list.push(sprite), addLine: (from) => list.push(from) };
  const getWindAt = (x) => getWind(x, time, STRENGTH);
  draw(stage, {
    time,
    getWind: getWindAt,
    getCarry: (x, since) => getCarry(x, since, time, STRENGTH),
  });
  return list;
}

describe("getCarry", () => {
  it("never brings back what the wind took along", () => {
    let last = 0;
    for (let time = START; time < START + 30; time += 0.1) {
      const carried = getCarry(200, START, time, STRENGTH);
      expect(carried).toBeGreaterThanOrEqual(last);
      last = carried;
    }
  });

  it("carries as far as the wind blew on the way", () => {
    let sum = 0;
    for (let time = START; time < START + 20; time += 0.01) {
      sum += getWind(200, time, STRENGTH) * 0.01;
    }
    expect(getCarry(200, START, START + 20, STRENGTH) / sum).toBeCloseTo(1, 1);
  });
});

describe("smoke and leaves", () => {
  const chimney = { x: 100, y: 80, far: 0.6, high: 24, drift: [3, 30], size: [0.04, 0.16] };
  const area = { left: 0, right: 640, top: 0, bottom: 300 };

  it("lets every puff go on its own way, without a jump", () => {
    const draw = (stage, now) => drawSmoke(stage, chimney, now);
    for (let time = START; time < START + 20; time += 0.1) {
      const before = look(draw, time);
      const after = look(draw, time + 0.05);
      // A new puff may come first in the list.
      const isSame = (a, b) => Math.hypot(a.x - b.x, a.foot - b.foot) < 1.2;
      const lost = before.filter(
        (puff) => puff.alpha > 0.05 && !after.some((b) => isSame(puff, b)),
      );
      expect(lost).toEqual([]);
    }
  });

  it("lets only a few leaves fall in summer", () => {
    const summer = { count: 5, area, far: [0.3, 0.6], isGreen: true, rest: 1.5 };
    const counts = Array.from(
      { length: 60 },
      (_, i) => look((stage, now) => drawLeaves(stage, summer, now), START + i * 3).length,
    );
    expect(Math.max(...counts)).toBeLessThanOrEqual(5);
    expect(Math.min(...counts)).toBeLessThan(3);
  });
});
