// What happens at the Thames, and when: the clock tower, the windows, the traffic, the boats and the tide.

import { describe, expect, it } from "vitest";
import { getLitWindows } from "../src/painted/views/thames/life.js";
import { BRIDGE_LAMPS, ROAD, getRoadPlace } from "../src/painted/views/thames/places.js";
import {
  BOAT_KINDS,
  drawBoatTrip,
  drawPier,
  getTide,
  getWeekday,
} from "../src/painted/views/thames/river.js";
import { getRush, getTraffic } from "../src/painted/views/thames/traffic.js";
import { getHands } from "../src/painted/whole/clock-hands.js";

const QUARTER = Math.PI / 2;
const DAY = 24 * 3600;
const FULL_MOON = 0.5;

describe("Big Ben", () => {
  it("shows the time of London with both hands", () => {
    expect(getHands(3)).toEqual({ hours: QUARTER, minutes: 0 });
    expect(getHands(15).hours).toBeCloseTo(QUARTER);
    // Half past 6: the small hand stands halfway to the 7.
    expect(getHands(18.5).hours).toBeCloseTo(QUARTER * 2 + Math.PI / 12);
    expect(getHands(18.5).minutes).toBeCloseTo(Math.PI);
  });
});

describe("the windows", () => {
  it("are lit in the evening, go out one after the other, and stay dark at the weekend", () => {
    const [wednesday, saturday] = [3, 6];
    const hours = [18, 20, 22, 23.5];
    const lit = hours.map((hour) => getLitWindows(hour, wednesday));
    lit.slice(1).forEach((share, i) => expect(share).toBeLessThan(lit[i]));
    expect(getLitWindows(3, wednesday)).toBeLessThan(0.1);
    expect(getLitWindows(18, saturday)).toBeLessThan(0.5 * getLitWindows(18, wednesday));
  });
});

describe("the traffic", () => {
  // Everybody who is on the bridge in some minutes from an hour on.
  const watch = (clock, minutes = 30) => {
    const seen = new Map();
    for (let seconds = 0; seconds < minutes * 60; seconds += 5) {
      for (const one of getTraffic(20000 * DAY + clock * 3600 + seconds, clock)) {
        seen.set(one.seed, one);
      }
    }
    return [...seen.values()];
  };

  it("is thickest at 8 and at 17, and thin at 3 in the night, with a bus also then", () => {
    const night = watch(3, 60);
    expect(watch(8, 60).length).toBeGreaterThan(5 * night.length);
    expect(watch(17, 60).length).toBeGreaterThan(watch(13, 60).length);
    expect(getRush(8)).toBeGreaterThan(getRush(11));
    expect(night.some(({ kind }) => kind === "bus")).toBe(true);
  });

  it("drives on the left: who comes to us is on the side of the bridge that is near us", () => {
    const start = 20000 * DAY + 12 * 3600;
    const [before, after] = [start, start + 1].map((time) => getTraffic(time, 12));
    for (const { seed, isLeft, meters } of before) {
      const later = after.find((one) => one.seed === seed);
      if (later) {
        expect(later.meters < meters).toBe(isLeft);
      }
    }
  });

  it("never lets one drive into the other", () => {
    for (let seconds = 0; seconds < 600; seconds += 1) {
      const all = getTraffic(20000 * DAY + 8 * 3600 + seconds, 8);
      for (const isLeft of [true, false]) {
        const lane = all.filter((one) => one.isLeft === isLeft).map(({ meters }) => meters);
        lane.sort((a, b) => a - b);
        lane.slice(1).forEach((meters, i) => expect(meters - lane[i]).toBeGreaterThan(13));
      }
    }
  });

  it("begins and ends outside the picture or behind the trees", () => {
    expect(getRoadPlace(ROAD.from).x).toBeLessThan(-30);
    expect(getRoadPlace(ROAD.to).x).toBeGreaterThan(BRIDGE_LAMPS.at(-1).x + 10);
  });
});

describe("the river", () => {
  it("is high in London about 2 hours after noon at new and at full moon, and low 6 hours later", () => {
    for (const moon of [0, FULL_MOON]) {
      expect(getTide(14, moon)).toBeGreaterThan(0.2);
      expect(getTide(20.2, moon)).toBeLessThan(0.03);
    }
  });

  it("has a tide that never jumps", () => {
    for (let hour = 0.05; hour < 24; hour += 0.05) {
      expect(Math.abs(getTide(hour, 0.31) - getTide(hour - 0.05, 0.31))).toBeLessThan(0.01);
    }
  });

  it("has boats for people by day, and the police at night", () => {
    const getWeight = (id, state) =>
      BOAT_KINDS.find((kind) => kind.id === id).weight({ weekday: 3, isWarm: true, ...state });
    expect(getWeight("riverBus", { clock: 12 })).toBeGreaterThan(1);
    expect(getWeight("riverBus", { clock: 3 })).toBe(0);
    expect(getWeight("sightseeing", { clock: 20 })).toBe(0);
    expect(getWeight("police", { clock: 2 })).toBeGreaterThan(getWeight("police", { clock: 13 }));
  });

  it("knows the day of the week", () => {
    // 2026-12-20 was a Sunday.
    expect(getWeekday(Date.UTC(2026, 11, 20) / 1000)).toBe(0);
    expect(getWeekday(Date.UTC(2026, 11, 23, 23, 59) / 1000)).toBe(3);
  });
});

describe("a boat that goes under the bridge at night", () => {
  // What the stage gets each half second of some trips up and down the river: the parts of the boat, and its lights.
  const watch = () => {
    const frames = [];
    for (const seed of [0, 1, 2, 3, 4, 5]) {
      for (let seconds = 0; seconds < 60; seconds += 0.5) {
        const [parts, lights] = [[], []];
        const stage = {
          pieces: { riverBus: { width: 440, unit: 2.4 } },
          add: (look) => look.stretch === undefined && parts.push(look),
          addLine: () => {},
          addGlow: (light) => lights.push(light),
        };
        const now = { time: seconds, hour: { lamp: 1 }, tide: 0.1 };
        drawBoatTrip(stage, { id: "riverBus", seconds, seed }, now);
        if (parts.length > 0) {
          parts.sort((a, b) => a.side * (a.part[0] - b.part[0]));
          frames.push({ parts, lights });
        }
      }
    }
    return frames;
  };

  it("is whole, and gets darker bit by bit with no line across it", () => {
    for (const { parts } of watch()) {
      const long = parts.reduce((sum, { part: [from, to] }) => sum + to - from, 0);
      expect(long).toBeCloseTo(1);
      parts.slice(1).forEach(({ alpha = 1 }, i) => {
        expect(Math.abs(alpha - (parts[i].alpha ?? 1))).toBeLessThan(0.06);
      });
    }
  });

  it("shows its light only before the bridge", () => {
    const getLight = ({ lights }) => lights[0]?.alpha ?? 0;
    const isBeforeBridge = ({ parts }) => parts.length === 1;
    const frames = watch();
    const [before, under] = [true, false].map((is) =>
      frames.filter((frame) => isBeforeBridge(frame) === is),
    );
    before.forEach((frame) => expect(getLight(frame)).toBeGreaterThan(0));
    expect(Math.max(...before.map(getLight))).toBeCloseTo(0.75);
    expect(under.some((frame) => getLight(frame) === 0)).toBe(true);
  });
});

describe("the pier", () => {
  const draw = (tide) => {
    const added = [];
    const stage = { add: (look) => added.push(look), addGlow: () => {} };
    drawPier(stage, { time: 0, hour: { lamp: 0 }, tide });
    return added;
  };

  it("floats: it rises with the tide, and the 2 boats at it too", () => {
    const [low, high] = [draw(0), draw(0.23)];
    expect(low.map(({ piece }) => piece)).toEqual(expect.arrayContaining(["pier", "riverBus"]));
    low.forEach(({ foot }, i) => expect(high[i].foot).toBeLessThan(foot - 2));
  });

  it("has its boats before it, and not behind", () => {
    const [pier, ...boats] = draw(0).filter(({ stretch }) => stretch === undefined);
    boats.forEach(({ far }) => expect(far).toBeLessThan(pier.far));
  });
});
