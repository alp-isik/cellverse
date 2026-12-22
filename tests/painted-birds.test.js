// The gulls of the painted views: one pose grows out of the other, and no bird jumps from place to place.

import { describe, expect, it } from "vitest";
import birdList from "../src/painted/shared/puppets/birds.json";
import { makeGulls } from "../src/painted/whole/gulls.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 1000000;
const PERCHES = [
  { x: 120, y: 260, far: 0.2, size: 1.5 },
  { x: 500, y: 250, far: 0.3, size: 1 },
];

// One gull, looked at every step seconds: { act, x, foot, tall } each time.
function watchGull({ seconds, step, night = () => 0 }) {
  const stage = makeStage({});
  const seen = [];
  stage.add = ({ piece, x, foot }) =>
    seen.push({ act: piece.act, x, foot: foot - piece.below / 4 });
  const sky = { top: 40, bottom: 160, far: 0.7, size: 0.7 };
  const draw = makeGulls(
    { stage, art: { birdList }, horizon: 200 },
    { count: 1, perches: PERCHES, sky },
  );
  for (let i = 0; i * step < seconds; i++) {
    draw({ time: START + i * step, hour: { night: night(i * step) }, weather: {} });
    stage.take();
  }
  return seen;
}

describe("a gull", () => {
  const seen = watchGull({ seconds: 500, step: 0.1 });

  it("bends down before it flies, and comes to rest after it", () => {
    const order = seen.map(({ act }) => act).filter((act, i, all) => act !== all[i - 1]);
    const from = order.indexOf("crouch");
    expect(order.slice(from, from + 5)).toEqual(["crouch", "fly", "settle", "stand", "crouch"]);
  });

  it("goes on its way without a jump", () => {
    const ways = seen
      .slice(1)
      .map(({ x, foot }, i) => Math.hypot(x - seen[i].x, foot - seen[i].foot));
    // 7.5 meters a second, and a meter is 17 units at the near place. The wings lift it a bit too.
    expect(Math.max(...ways)).toBeLessThan(22);
  });

  it("stays at its place at night, and does not vanish from the air", () => {
    const night = watchGull({ seconds: 900, step: 0.5, night: (at) => (at > 100 ? 1 : 0) });
    const late = night.slice(600);
    expect(new Set(late.map(({ act }) => act))).toEqual(new Set(["sleep"]));
    expect(new Set(late.map(({ x }) => Math.round(x))).size).toBeLessThanOrEqual(2);
    const ways = night.slice(1).map(({ x }, i) => Math.abs(x - night[i].x));
    expect(Math.max(...ways)).toBeLessThan(110);
  });
});
