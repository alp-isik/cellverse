// What a visitor of the painted views sees move: nothing jumps, nothing goes away in the open, and all of it goes with one wind.

import { describe, expect, it } from "vitest";
import harbourList from "../src/painted/views/harbour/fine/sprites.json";
import { makeLife as makeHarbour } from "../src/painted/views/harbour/life.js";
import hillsList from "../src/painted/views/hills/fine/sprites.json";
import { makeLife as makeHills } from "../src/painted/views/hills/life.js";
import tundraList from "../src/painted/views/tundra/fine/sprites.json";
import { makeLife as makeTundra } from "../src/painted/views/tundra/life.js";
import { getCarry, getWind } from "../src/painted/engine/wind.js";
import { getBoatPictures } from "../src/painted/whole/boats.js";
import { drawDustDevil } from "../src/painted/whole/dust.js";
import { drawFlag } from "../src/painted/whole/flag.js";
import { drawSmoke } from "../src/painted/whole/smoke.js";
import { watchLife } from "./watch-life.js";

const FRAME = 1 / 30;
// Seconds since 1970, like in the page: a mistake with the time shows only at big numbers.
const NOW = 1.78e9;
const SUMMER = { at: 1 };

const getSteps = (values) => values.slice(1).map((value, i) => Math.abs(value - values[i]));

// The sprites that a part of a view draws at a time.
function look(draw, time, windSide = 1) {
  const list = [];
  const stage = { pieces: { flag: { units: 20 } }, add: (sprite) => list.push(sprite) };
  draw(stage, {
    time,
    windSide,
    weather: { wind: 1 },
    getWind: (x) => getWind(x, time, 1, windSide),
    getCarry: (x, since) => getCarry(x, since, time, 1, windSide),
  });
  return list;
}

describe("what moves", () => {
  // On the left they come from behind the houses, and on the right the big ship hides them.
  it("lets a boat of the harbour go only when something hides it", () => {
    const watched = { clock: 9, minutes: 60, step: 4, season: SUMMER };
    const { moments } = watchLife({ makeLife: makeHarbour, list: harbourList }, watched);
    for (const name of ["ferry", "tug", "sail"]) {
      const places = moments.map((all) => all.find(({ piece }) => piece === name)?.x);
      const last = places.filter((x, i) => x !== undefined && places[i + 1] === undefined);
      expect(last.length).toBeGreaterThan(1);
      for (const x of last.slice(0, -1)) {
        expect(x < 100 || x > 420).toBe(true);
      }
    }
  });

  it("lets the big ship ride slowly, and never far", () => {
    const watched = { clock: 9, minutes: 1, step: 0.1, season: SUMMER };
    const life = [];
    const makeLife = (parts) => {
      const real = makeHarbour(parts);
      return {
        draw: (now) => {
          life.push(real.draw(now));
          return life.at(-1);
        },
      };
    };
    watchLife({ makeLife, list: harbourList }, watched);
    const down = life.map(({ values }) => values.uAfloat[1]);
    expect(Math.max(...down) - Math.min(...down)).toBeGreaterThan(0.5);
    expect(Math.max(...down.map(Math.abs))).toBeLessThan(3);
    expect(Math.max(...getSteps(down))).toBeLessThan(0.15);
  });

  it("holds the sails of the mill where they are when a storm comes", () => {
    let draws = 0;
    const weather = {
      get isStormy() {
        draws += 1;
        return draws > 60 && draws < 120;
      },
    };
    const watched = { clock: 12, minutes: 0.1, step: FRAME, season: SUMMER, yearMonth: 6, weather };
    const { moments } = watchLife({ makeLife: makeHills, list: hillsList }, watched);
    const turns = moments.map((all) => all.find(({ piece }) => piece === "sails").turn);
    expect(turns[100]).toBe(turns[70]);
    expect(turns[150]).not.toBe(turns[100]);
    const quick = getSteps(turns).filter((step) => step > 0.1 && step < 6);
    expect(quick).toEqual([]);
  });

  it("lets the ice floes drift on over midnight, and holds them when the bay freezes", () => {
    let frames = 0;
    const season = {
      at: 2,
      snowfall: 1,
      get frost() {
        frames += 1;
        return frames > 300 ? 1 : 0.3;
      },
    };
    const place = { latitude: 64.18, longitude: -51.72 };
    const drift = [];
    const makeLife = (parts) => {
      const real = makeTundra(parts);
      const draw = (now) => {
        const info = real.draw(now);
        drift.push({ x: info.values.uDriftIce[0], ice: now.season.ice });
        return info;
      };
      return { draw };
    };
    const watched = { clock: 23.998, minutes: 0.3, step: FRAME, season, yearMonth: 1.5, place };
    watchLife({ makeLife, list: tundraList }, { ...watched, waterKind: "sea" });
    expect(drift[0].ice).toBeLessThan(0.7);
    expect(drift.at(-1).ice).toBeGreaterThan(0.7);
    const steps = getSteps(drift.map(({ x }) => x));
    expect(steps[100]).toBeGreaterThan(0);
    expect(steps.at(-1)).toBe(0);
    expect(Math.max(...steps)).toBeLessThan(0.001);
  });

  it("lets a flag wave without a jump, also in gusts and late in the year", () => {
    const flag = { piece: "flag", x: 300, y: 50, far: 0.5, size: 0.62 };
    const draw = (stage, now) => drawFlag(stage, flag, now);
    const ends = Array.from({ length: 900 }, (_, i) => look(draw, NOW + i * FRAME).at(-1).foot);
    expect(Math.max(...ends) - Math.min(...ends)).toBeGreaterThan(0.5);
    expect(Math.max(...getSteps(ends))).toBeLessThan(0.6);
  });

  it("turns a boat from one picture into the next, and never shows another one at once", () => {
    expect(getBoatPictures(90)).toEqual([{ angle: 90, shown: 1 }]);
    const getShown = (degrees, angle) =>
      getBoatPictures(degrees).find((picture) => picture.angle === angle)?.shown ?? 0;
    for (let degrees = 0; degrees < 180; degrees += 0.5) {
      expect(Math.max(...getBoatPictures(degrees).map(({ shown }) => shown))).toBe(1);
      for (const angle of [0, 45, 90, 135, 180]) {
        const change = getShown(degrees + 0.5, angle) - getShown(degrees, angle);
        expect(Math.abs(change)).toBeLessThan(0.1);
      }
    }
  });

  it("blows smoke, dust and a flag to the side of the wind", () => {
    const floor = { getMeter: () => 8, getFar: () => 0.5 };
    const smoke = { x: 300, y: 80, far: 0.6, high: 24, drift: [3, 30], size: [0.04, 0.16] };
    const devil = { x: 300, foot: 200, seconds: 20 };
    const draws = [
      (stage, now) => drawSmoke(stage, smoke, now),
      (stage, now) => drawDustDevil(stage, floor, devil, now),
    ];
    for (const draw of draws) {
      const getMiddle = (side) => {
        const list = look(draw, NOW, side);
        return list.reduce((sum, { x }) => sum + x, 0) / list.length;
      };
      expect(getMiddle(1)).toBeGreaterThan(302);
      expect(getMiddle(-1)).toBeLessThan(298);
    }
    const flag = { piece: "flag", x: 300, y: 50, far: 0.5, size: 0.62 };
    expect(look((stage, now) => drawFlag(stage, flag, now), NOW, -1)[0].side).toBe(-1);
  });
});
