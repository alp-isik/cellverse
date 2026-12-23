// @vitest-environment jsdom
// How a painted view changes: the light, the weather and the season come softly, in the order of nature.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import { getPace, makeSpring, stepSpring } from "../src/painted/engine/spring.js";
import { makePictureFlow } from "../src/painted/picture-flow.js";
import { WEATHER_LOOKS } from "../src/world/weather/weather.js";
import { getSunTimes } from "../src/world/sky/sun.js";

const FRAME = 1 / 60;
const MOON = { phase: 0.4, behind: 144, declination: 5 };
const JULY = getSunTimes(new Date("2026-07-15T12:00:00Z"), 59.9, 10.75);
const JANUARY = getSunTimes(new Date("2026-01-15T12:00:00Z"), 59.9, 10.75);
const SUMMER = getSeason({ at: 1 });
const WINTER = getSeason({ at: 4 });

function makeNow({ hour = 12, kind = "clear", season = SUMMER, sunTimes = JULY, place = "Oslo" }) {
  const look = { ...WEATHER_LOOKS[kind], storm: kind === "storm" ? 1 : 0, aurora: 0 };
  return { hour, sunTimes, moon: MOON, look, kind, season, placeKey: place };
}

// Runs a flow for some seconds, and gives what showed in each frame.
function run(flow, now, seconds, { isAtOnce = false, isCalm = false } = {}) {
  return Array.from({ length: Math.round(seconds / FRAME) }, () =>
    flow.step(makeNow(now), { seconds: FRAME, isAtOnce, isCalm }),
  );
}

function start(now) {
  const flow = makePictureFlow();
  run(flow, now, 0.1);
  return flow;
}

const getMostStep = (values) =>
  Math.max(...values.slice(1).map((value, i) => Math.abs(value - values[i])));
const getFirst = (frames, isThere) => frames.findIndex(isThere);

describe("a spring", () => {
  it("arrives in the asked time, without going past its goal", () => {
    const spring = makeSpring(0);
    const values = Array.from({ length: 120 }, () => stepSpring(spring, 1, FRAME, getPace(2)));
    expect(values.at(-1)).toBeGreaterThan(0.94);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
  });

  it("goes the same way with few long frames as with many short ones", () => {
    const slow = makeSpring(0);
    const fast = makeSpring(0);
    for (let i = 0; i < 10; i++) {
      stepSpring(slow, 1, 0.1, 2);
    }
    for (let i = 0; i < 100; i++) {
      stepSpring(fast, 1, 0.01, 2);
    }
    expect(slow.value).toBeCloseTo(fast.value, 6);
  });
});

describe("the weather of a painted view", () => {
  it("shows the first weather at once", () => {
    const [first] = run(makePictureFlow(), { kind: "rain" }, FRAME);
    expect(first.look).toMatchObject({ cloudCover: 1, rain: 0.6, wind: 20 });
  });

  it("lets clouds come before the rain, in 2 to 4 seconds and with no jump", () => {
    const frames = run(start({}), { kind: "rain" }, 6);
    const cover = frames.map(({ look }) => look.cloudCover);
    const rain = frames.map(({ look }) => look.rain);
    expect(getMostStep(cover)).toBeLessThan(0.02);
    expect(getMostStep(rain)).toBeLessThan(0.02);
    const firstDrops = getFirst(frames, ({ look }) => look.rain > 0.02) * FRAME;
    expect(cover[Math.round(firstDrops / FRAME)]).toBeGreaterThan(0.5);
    const isThere = getFirst(frames, ({ look }) => look.rain > 0.5) * FRAME;
    expect(isThere).toBeGreaterThan(2);
    expect(isThere).toBeLessThan(4);
  });

  it("stops the rain before the sky gets blue again", () => {
    const frames = run(start({ kind: "rain" }), { kind: "clear" }, 6);
    const blue = frames.find(({ look }) => look.cloudCover < 0.5);
    expect(blue.look.rain).toBeLessThan(0.1);
    expect(frames.at(-1).look.cloudCover).toBeLessThan(0.02);
  });

  it("goes on from what is there after a second click in the middle", () => {
    const flow = start({});
    const before = run(flow, { kind: "rain" }, 1.4).at(-1).look;
    const [after] = run(flow, { kind: "fog" }, FRAME);
    for (const name of ["cloudCover", "rain", "fog", "wind"]) {
      expect(Math.abs(after.look[name] - before[name])).toBeLessThan(name === "wind" ? 0.5 : 0.02);
    }
  });

  it("pushes the clouds only forward, and stands still in the end", () => {
    const flow = start({});
    const frames = [...run(flow, { kind: "rain" }, 5), ...run(flow, { kind: "clear" }, 12)];
    const pushes = frames.map(({ cloudPush }) => cloudPush);
    expect(pushes.every((push, i) => i === 0 || push >= pushes[i - 1])).toBe(true);
    expect(frames.at(-1).isMoving).toBe(false);
  });

  it("covers the ground only after flakes fall", () => {
    const flow = start({});
    const snowy = getSeason({ at: 1, snowfall: 0.62 });
    const frames = run(flow, { kind: "snow", season: snowy }, 8);
    const white = frames.find(({ season }) => season.snow > 0.05);
    expect(white.look.snow).toBeGreaterThan(0.2);
    expect(frames.at(-1).season.snow).toBeCloseTo(0.62, 1);
  });
});

describe("the light of a painted view", () => {
  it("runs from noon to the evening, past all hours between them", () => {
    const hours = run(start({ hour: 12 }), { hour: 21 }, 5).map(({ hour }) => hour);
    expect(hours[0]).toBeLessThan(12.2);
    expect(getMostStep(hours)).toBeLessThan(0.15);
    expect(hours.at(-1)).toBeCloseTo(21, 1);
  });

  it("takes the shorter way past midnight", () => {
    const hours = run(start({ hour: 23 }), { hour: 5 }, 5).map(({ hour }) => hour);
    expect(hours.every((hour) => hour >= 22.9 || hour <= 5.01)).toBe(true);
    expect(hours.at(-1)).toBeCloseTo(5, 1);
  });

  it("follows a day that runs fast without falling behind", () => {
    const flow = start({ hour: 12 });
    for (let i = 1; i <= 60; i++) {
      const [{ hour }] = run(flow, { hour: 12 + i * FRAME }, FRAME);
      expect(hour).toBeCloseTo(12 + i * FRAME, 6);
    }
  });

  it("makes the days shorter when the date jumps, and never moves the sun in one step", () => {
    const frames = run(start({}), { season: WINTER, sunTimes: JANUARY }, 5);
    const halfDays = frames.map(({ sunTimes }) => sunTimes.halfDayHours);
    expect(getMostStep(halfDays)).toBeLessThan(0.1);
    expect(halfDays.at(-1)).toBeCloseTo(JANUARY.halfDayHours, 1);
  });
});

describe("the season of a painted view", () => {
  it("lets leaves turn, then fall, then snow come", () => {
    const frames = run(start({}), { season: WINTER, sunTimes: JANUARY }, 9);
    const half = (name) => getFirst(frames, ({ season }) => season[name] > 0.5);
    expect(half("turned")).toBeLessThan(half("fallen"));
    expect(half("fallen")).toBeLessThan(half("snow"));
    expect(half("snow")).toBeLessThan(half("ice"));
    expect(frames.some(({ season }) => season.leavesFall)).toBe(true);
    expect(frames.at(-1).season).toMatchObject({ leavesFall: false });
    expect(frames.at(-1).season.ice).toBeGreaterThan(0.98);
  });

  it("melts the snow before the leaves come back", () => {
    const frames = run(start({ season: WINTER }), { season: getSeason({ at: 0 }) }, 9);
    const half = (name) => getFirst(frames, ({ season }) => season[name] < 0.5);
    expect(half("snow")).toBeLessThan(half("fallen"));
    expect(frames.at(-1).season.fallen).toBeLessThan(0.02);
  });
});

describe("a soft fade to another picture", () => {
  it("comes at a new place, and all values are there at once", () => {
    const flow = start({ kind: "rain" });
    const [before] = run(flow, { kind: "rain" }, FRAME);
    const [after] = run(flow, { kind: "clear", hour: 20, place: "Rome" }, FRAME);
    expect(after.fadeNumber).toBe(before.fadeNumber + 1);
    expect(after).toMatchObject({ hour: 20, look: { rain: 0, cloudCover: 0 } });
  });

  it("takes the place of all motion for a visitor who wants less of it", () => {
    const flow = start({});
    const calm = { isCalm: true };
    const [still] = run(flow, {}, FRAME, calm);
    const [rain, next] = run(flow, { kind: "rain" }, 2 * FRAME, calm);
    expect(rain.fadeNumber).toBe(still.fadeNumber + 1);
    expect(next.fadeNumber).toBe(rain.fadeNumber);
    expect(rain.look.rain).toBe(0.6);
    const [evening] = run(flow, { kind: "rain", hour: 21 }, FRAME, calm);
    expect(evening).toMatchObject({ hour: 21, fadeNumber: next.fadeNumber + 1 });
  });

  it("does not come while nothing of the view shows", () => {
    const flow = start({});
    const [before] = run(flow, {}, FRAME);
    const [after] = run(flow, { place: "Rome", kind: "snow" }, FRAME, { isAtOnce: true });
    expect(after.fadeNumber).toBe(before.fadeNumber);
    expect(after.look.snow).toBe(0.7);
  });
});
