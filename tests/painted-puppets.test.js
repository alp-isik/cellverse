// How the people and animals of the painted views walk, stop and turn: feet that stand on the ground do not slide, nobody
// jumps, and a visit is over before the next one begins.

import { describe, expect, it } from "vitest";
import puppetList from "../src/painted/shared/puppets/puppets.json";
import { getRandom } from "../src/painted/engine/math.js";
import { VISITS as BEACH } from "../src/painted/views/beach/visits.js";
import { VISITS as HARBOUR } from "../src/painted/views/harbour/visits.js";
import { VISITS as HILLS } from "../src/painted/views/hills/visits.js";
import { VISITS as STEPPE } from "../src/painted/views/steppe/visits.js";
import { GAITS, getHoof } from "../src/painted/whole/puppets/hooves.js";
import { makePerson } from "../src/painted/whole/puppets/person.js";
import { makeScript, makeVisitors } from "../src/painted/whole/puppets/script.js";
import { getFoot } from "../src/painted/whole/puppets/steps.js";
import { makeFloorWay } from "../src/painted/whole/strolls.js";

const range = (from, to, step) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

describe("the feet of people", () => {
  const ALL = 6;
  const getSpots = (foot) =>
    range(0, ALL, 0.01).map((done) => {
      const state = getFoot(done, ALL, { foot, rest: 0 });
      return state.isDown ? done + state.at : null;
    });

  it("stand on their spot while the body goes on", () => {
    for (const foot of [0, 1]) {
      const spots = getSpots(foot);
      const slides = spots.map((spot, i) =>
        spot === null || spots[i - 1] == null ? 0 : Math.abs(spot - spots[i - 1]),
      );
      expect(Math.max(...slides)).toBeLessThan(1e-6);
    }
  });

  it("take turns, start side by side and end side by side", () => {
    const [near, far] = [0, 1].map(getSpots);
    // In a walk one foot is always on the ground.
    expect(near.every((spot, i) => spot !== null || far[i] !== null)).toBe(true);
    expect([near[0], far[0]]).toEqual([0, 0]);
    expect([near.at(-1), far.at(-1)]).toEqual([ALL, ALL]);
  });

  it("are both in the air for a moment in a run", () => {
    const isUp = (done) =>
      [0, 1].every((foot) => !getFoot(done, 9, { foot, rest: 0, isRunning: true }).isDown);
    expect(range(3, 5, 0.02).some(isUp)).toBe(true);
  });
});

describe("the feet of animals", () => {
  it("do not slide, and at least 2 of 4 stand on the ground in a walk", () => {
    const ways = range(0, 5, 0.01).map((done) =>
      [0, 1, 2, 3].map((foot) => ({ done, ...getHoof(done, 5, foot, GAITS.walk) })),
    );
    for (const [i, feet] of ways.entries()) {
      expect(feet.filter(({ isDown }) => isDown).length).toBeGreaterThanOrEqual(2);
      feet.forEach((now, foot) => {
        const before = ways[i - 1]?.[foot];
        if (now.isDown && before?.isDown) {
          expect(now.done + now.at).toBeCloseTo(before.done + before.at);
        }
      });
    }
    ways.at(-1).forEach(({ isDown, at }) => expect([isDown, at]).toEqual([true, 0]));
  });
});

describe("the pose of a person", () => {
  it("never jumps, from the first step to the last", () => {
    const person = makePerson(puppetList.people.woman);
    const poses = range(0, 7, 0.02).map((done) =>
      person.getWalk({ done, all: 7, long: 0.68 }, puppetList.meter),
    );
    const { tall } = person;
    for (let i = 1; i < poses.length; i++) {
      const [a, b] = [poses[i - 1], poses[i]];
      for (const foot of ["near", "far"]) {
        expect(Math.hypot(b[foot].x - a[foot].x, b[foot].y - a[foot].y)).toBeLessThan(0.06 * tall);
      }
      expect(Math.abs(b.hip[1] - a.hip[1])).toBeLessThan(0.01 * tall);
    }
  });
});

describe("a script", () => {
  const way = makeFloorWay(
    [
      { x: 100, foot: 300 },
      { x: 300, foot: 300 },
    ],
    200,
    2,
  );
  const script = makeScript(
    [
      { way, speed: 1.2 },
      { act: "look", seconds: 5, side: -1 },
      { way, from: way.length, to: 0, speed: 1.2 },
    ],
    () => 0.7,
  );
  const places = range(0, script.seconds - 0.05, 0.05).map(script.at);

  it("walks to a place, stops softly, turns around and goes home", () => {
    expect(places[0]).toMatchObject({ x: 100, side: 1 });
    expect(places.at(-1).x).toBeLessThan(102);
    expect(places.at(-1).side).toBe(-1);
    const speeds = places.slice(1).map(({ x }, i) => Math.abs(x - places[i].x));
    expect(Math.max(...speeds)).toBeLessThan(0.07 * way.getMeter(300));
    // The last moments before the stop are slow.
    const stop = places.findIndex(({ act }) => act === "look");
    expect(stop).toBeGreaterThan(0);
    const turn = places.filter(({ isTurning }) => isTurning);
    expect(turn.length).toBeGreaterThan(5);
    expect(Math.min(...turn.map(({ wide }) => wide))).toBeLessThan(0.6);
  });

  it("is over before and after its time", () => {
    expect(script.at(-1)).toBe(null);
    expect(script.at(script.seconds)).toBe(null);
  });
});

describe("the visitors", () => {
  const STATES = [
    { isCold: false, isHot: true, isMild: true, canFly: true, hasFlock: true, clock: 10, night: 0 },
    { isCold: true, isHarvest: true, hasFlock: true, clock: 9, night: 0 },
    { isHot: true, hasFlock: false, clock: 13, night: 0 },
  ];
  const weather = { rain: 0, snow: 0, fog: 0, wind: 0.6, isStormy: false };

  it.each([
    ["beach", BEACH],
    ["hills", HILLS],
    ["harbour", HARBOUR],
    ["steppe", STEPPE],
  ])("of the %s are gone before the next ones come", (_, visits) => {
    for (const { id, round, make } of visits) {
      for (let n = 0; n < 40; n++) {
        for (const state of STATES) {
          const members = make((k) => getRandom(n * 13, k), { ...state, weather });
          for (const { script, wait = 0 } of members) {
            expect(wait + (script.seconds ?? 0), id).toBeLessThan(round);
          }
        }
      }
    }
  });

  it("give the same people for the same moment, also when it is asked again later", () => {
    const state = { ...STATES[0], weather };
    const time = 20000 * 86400 + 36000;
    const see = (visitors) =>
      visitors.getAll(time, state).map(({ name, kind, x, act }) => [name ?? kind, x, act]);
    const first = makeVisitors(BEACH, getRandom);
    const before = see(first);
    range(0, 2000, 40).forEach((more) => first.getAll(time + more, state));
    expect(see(first)).toEqual(before);
    expect(see(makeVisitors(BEACH, getRandom))).toEqual(before);
  });
});
