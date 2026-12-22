// What happens at the lighthouse Dyna, and when: its light, its flag and the boats that pass.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/dyna/fine/sprites.json";
import { getFlagHeight, getLamp, makeLife } from "../src/painted/views/dyna/life.js";
import { getNames, watchLife } from "./watch-life.js";

const SUMMER = { at: 1 };
const WINTER = { at: 3.6 };
const SMALL_BOATS = ["sail", "oldSail", "motorboat"];
const BOATS = [...SMALL_BOATS, "islandBoatLeft", "islandBoatRight"];
const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 60, step: 4, season: SUMMER, ...options });

describe("the light of Dyna", () => {
  it("goes dark 3 times in every 8 seconds, and is on for most of them", () => {
    const seen = Array.from({ length: 160 }, (_, i) => getLamp(1000 * 8 + i * 0.05) > 0.5);
    const times = seen.filter((isOn, i) => !isOn && seen.at(i - 1)).length;
    expect(times).toBe(3);
    expect(seen.filter(Boolean).length).toBeGreaterThan(80);
  });

  it("is the same 8 seconds later", () => {
    for (let time = 0; time < 8; time += 0.3) {
      expect(getLamp(time + 8)).toBeCloseTo(getLamp(time), 5);
    }
  });
});

describe("the flag of Dyna", () => {
  const DAY = { isSun: true, height: 20 };
  const july = (clock, sun = DAY) => getFlagHeight({ clock, sun, yearMonth: 6 });
  const january = (clock, sun = DAY) => getFlagHeight({ clock, sun, yearMonth: 0 });

  it("goes up at 8 in summer and at 9 in winter", () => {
    expect(july(7.9)).toBe(0);
    expect(july(8.1)).toBe(1);
    expect(january(8.9)).toBe(0);
    expect(january(9.1)).toBe(1);
  });

  it("comes down with the sun, and at 21 at the latest", () => {
    expect(january(15.5, { isSun: true, height: -0.1 })).toBe(0);
    expect(july(20.9)).toBe(1);
    expect(july(21.1)).toBe(0);
    expect(july(12, { isSun: false, height: 30 })).toBe(0);
  });

  it("stays down in a storm", () => {
    const hasFlag = (weather) => getNames(watch({ clock: 13, minutes: 5, weather })).has("flag");
    expect(hasFlag({})).toBe(true);
    expect(hasFlag({ isStormy: true })).toBe(false);
  });
});

describe("the fjord at Dyna", () => {
  it("has small boats on a summer day, and none in winter, at night or in the rain", () => {
    const hasBoats = (options) => {
      const names = getNames(watch(options));
      return SMALL_BOATS.some((name) => names.has(name));
    };
    expect(hasBoats({ clock: 14 })).toBe(true);
    expect(hasBoats({ clock: 14, season: WINTER })).toBe(false);
    expect(hasBoats({ clock: 1 })).toBe(false);
    expect(hasBoats({ clock: 14, weather: { rain: 0.6 } })).toBe(false);
  });

  it("never has 2 boats at a time, and each one goes on without a jump until it has left the picture", () => {
    const { moments } = watch({ clock: 13, minutes: 120, step: 1 });
    const getBoats = (moment) => moment.filter(({ piece }) => BOATS.includes(piece));
    // No boat is longer than 60 units here.
    const isOutside = ({ x }) => x < -30 || x > 670;
    let before = [];
    for (const moment of moments) {
      const boats = getBoats(moment);
      expect(boats.length).toBeLessThan(2);
      for (const boat of before) {
        const now = boats.find(({ piece }) => piece === boat.piece);
        // The fastest one goes about 4 meters in the second between 2 moments: 17 units.
        const goesOn = now && Math.abs(now.x - boat.x) < 18;
        // Another boat of the same sort can come just after it, on the other side.
        const hasLeft = isOutside(boat) && (!now || isOutside(now));
        expect(goesOn || hasLeft, `${boat.piece} at ${boat.x}`).toBe(true);
      }
      before = boats;
    }
  });
});
