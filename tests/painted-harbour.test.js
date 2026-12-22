// Who is in the painted harbour, and when. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import { makeLife } from "../src/painted/views/harbour/life.js";
import list from "../src/painted/views/harbour/fine/sprites.json";
import { makeStage } from "../src/painted/whole/stage.js";

const { pieces } = list;
const DAY = 24 * 3600;

// The pieces that show at an hour of a day, with their places. day: another number is another day.
function watch(clock, { rain = 0, at = 1, day = 20000, seconds = 0 } = {}) {
  const stage = makeStage(pieces);
  const drawn = [];
  const life = makeLife({
    stage: {
      ...stage,
      add: (sprite) => {
        drawn.push(sprite);
        stage.add(sprite);
      },
    },
  });
  const isNight = clock < 5 || clock > 21;
  const { values } = life.draw({
    time: day * DAY + clock * 3600 + seconds,
    clock,
    hour: { night: isNight ? 1 : 0, lamp: isNight ? 1 : 0, lowSun: 0, shadow: isNight ? 0 : 0.6 },
    season: { at, snow: 0, isWarm: true },
    weather: { rain, snow: 0, fog: 0, cover: rain, clouds: rain, wind: 0.4, isStormy: false },
    sun: { x: 320, y: 60 },
    cloudTravel: 0,
    getWind: () => 0.4,
  });
  return { drawn, names: drawn.map(({ piece }) => piece), values };
}

describe("the harbour", () => {
  it("has the old sailor by day, and not at night or in the rain", () => {
    const isThere = (names) => names.some((name) => name.startsWith("sailor"));
    expect(isThere(watch(12).names)).toBe(true);
    expect(isThere(watch(23).names)).toBe(false);
    expect(isThere(watch(12, { rain: 1 }).names)).toBe(false);
  });

  it("dresses the people for the heat in summer, and for the cold in autumn and winter", () => {
    expect(watch(12, { at: 1 }).names).toContain("sailorWarm-own");
    for (const at of [0, 2, 4]) {
      expect(watch(12, { at }).names).toContain("sailor-own");
    }
  });

  it("always has exactly one cat", () => {
    for (let seconds = 0; seconds < 1800; seconds += 7) {
      const cats = watch(12, { seconds }).drawn.filter(
        ({ piece, mode = 0 }) => piece.startsWith("cat") && mode === 0,
      );
      expect(cats).toHaveLength(1);
    }
  });

  it("lets nobody jump on the quay: a tenth of a second is a small step", () => {
    const isPerson = ({ piece, mode = 0 }) => /^(woman|docker)(Warm)?-/.test(piece) && mode === 0;
    const getPlaces = (seconds) =>
      new Map(
        watch(12, { seconds })
          .drawn.filter(isPerson)
          .map(({ piece, foot }) => [piece.split("-")[0], foot]),
      );
    let before = getPlaces(0);
    let seen = 0;
    for (let seconds = 0.1; seconds < 400; seconds += 0.1) {
      const now = getPlaces(seconds);
      for (const [name, foot] of now) {
        if (before.has(name)) {
          seen += 1;
          expect(Math.abs(foot - before.get(name))).toBeLessThan(2);
        }
      }
      before = now;
    }
    expect(seen).toBeGreaterThan(500);
  });

  it("gets wet stones in the rain and at night", () => {
    const dry = watch(12).values.uWet;
    expect(watch(12, { rain: 1 }).values.uWet).toBeGreaterThan(dry + 0.5);
    expect(watch(23).values.uWet).toBeGreaterThan(dry + 0.3);
  });
});
