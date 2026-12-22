// The waves of the painted beach: how they come in, and the big one that breaks at the left edge.

import { describe, expect, it } from "vitest";
import { drawBigWave } from "../src/painted/whole/big-wave.js";
import { getWaterEdge, getWaveTime, getWayOut } from "../src/painted/whole/shaders/surf.js";

const SECONDS = Array.from({ length: 1200 }, (_, i) => 1000 + i * 0.1);

describe("the waves", () => {
  it("come in faster in deep water than near the shore", () => {
    expect(getWayOut(0)).toBe(0);
    expect(getWayOut(10) - getWayOut(9)).toBeGreaterThan(getWayOut(2) - getWayOut(1));
  });

  it("run up the sand and back without a jump", () => {
    const place = { across: 0.2, away: 1.8 };
    const edges = SECONDS.map((time) => getWaterEdge(time, place, 1));
    expect(Math.min(...edges)).toBeLessThan(-0.5);
    expect(Math.max(...edges)).toBeGreaterThan(0.2);
    for (let i = 1; i < edges.length; i++) {
      expect(Math.abs(edges[i] - edges[i - 1])).toBeLessThan(0.2);
    }
  });
});

describe("the waves of a fjord", () => {
  it("wash up and down only a bit, and come faster one after the other", () => {
    const place = { across: 0.2, away: 1.8 };
    const getReach = (swell) => {
      const edges = SECONDS.map((time) => getWaterEdge(time, place, swell));
      return Math.max(...edges) - Math.min(...edges);
    };
    expect(getReach(0.15)).toBeLessThan(getReach(1) / 2);
    expect(getWaveTime(10, 0.06)).toBeGreaterThan(15);
    expect(getWaveTime(10, 0.9)).toBe(10);
  });
});

describe("the big wave", () => {
  // Every piece is 320 units wide, like the painted ones.
  const NAMES = Array.from({ length: 21 }, (_, i) => "wave" + (i + 1));
  const pieces = Object.fromEntries(
    NAMES.map((name) => [name, { width: 768, height: 320, unit: 2.4 }]),
  );
  const way = { reach: 205, horizon: 207.5, tilt: 0, hasSurfer: false };
  const watch = (time) => {
    const drawn = [];
    const stage = { pieces, add: (sprite) => drawn.push(sprite) };
    const foam = drawBigWave(stage, way, { time, weather: { wind: 0.4 } });
    return { drawn, foam };
  };

  it("goes through its pictures in their order", () => {
    const moments = SECONDS.flatMap((time) => watch(time).drawn.map(({ piece }) => piece));
    const first = moments.indexOf("wave1");
    const order = [...new Set(moments.slice(first))];
    expect(order).toEqual(NAMES);
  });

  it("is always cut by the left edge of the picture, and never stands free in the sea", () => {
    for (const { x, size } of SECONDS.flatMap((time) => watch(time).drawn)) {
      expect(x - 160 * size).toBeLessThanOrEqual(0);
    }
  });

  it("leaves its foam to one of the waves of the beach", () => {
    const foams = SECONDS.map((time) => watch(time).foam);
    expect(foams.some(([number, power]) => number > 0 && power === 1)).toBe(true);
  });
});
