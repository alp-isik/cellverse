// What happens at the Golden Horn, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/goldenhorn/fine/sprites.json";
import { getTowerSign, makeLife } from "../src/painted/views/goldenhorn/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });
const DRY = { rain: 0, snow: 0, fog: 0 };

describe("the Golden Horn", () => {
  it("shows the weather of tomorrow in the light of the Beyazıt Tower", () => {
    const getColor = (tomorrow) => watch({ clock: 21, tomorrow }).values.uFloodColor;
    const getStrongest = (color) => ["red", "green", "blue"][color.indexOf(Math.max(...color))];
    expect(getStrongest(getColor("clear"))).toBe("blue");
    expect(getStrongest(getColor("overcast"))).toBe("blue");
    expect(getStrongest(getColor("rain"))).toBe("green");
    expect(getStrongest(getColor("storm"))).toBe("green");
    expect(getStrongest(getColor("snow"))).toBe("red");
    const [red, green, blue] = getColor("fog");
    expect(Math.min(red, green)).toBeGreaterThan(3 * blue);
  });

  it("goes by the weather now when nobody knows the one of tomorrow", () => {
    expect(getTowerSign(null, DRY)).toBe("clear");
    expect(getTowerSign(null, { ...DRY, rain: 1 })).toBe("rain");
    expect(getTowerSign(null, { ...DRY, snow: 1 })).toBe("snow");
    expect(getTowerSign(null, { ...DRY, fog: 1 })).toBe("fog");
    expect(getTowerSign("clear", { ...DRY, rain: 1 })).toBe("clear");
  });

  it("has one small boat at a time, on a dry day and never at night", () => {
    const getBoats = ({ moments }) =>
      moments.map((sprites) => sprites.filter(({ piece }) => piece === "motorboat").length);
    const day = { clock: 11, minutes: 300, step: 20, place: { temperature: 27 } };
    expect(Math.max(...getBoats(watch(day)))).toBe(1);
    const night = { ...day, clock: 22 };
    expect(Math.max(...getBoats(watch(night)))).toBe(0);
    const rain = { ...day, weather: { rain: 1 } };
    expect(Math.max(...getBoats(watch(rain)))).toBe(0);
  });

  it("has more light on the water in the evening than late at night", () => {
    const getLight = (clock) =>
      watch({ clock }).values.uStreaks.map(([, , , strength]) => strength);
    expect(Math.min(...getLight(20))).toBeGreaterThan(0);
    expect(Math.max(...getLight(3))).toBeLessThan(0.5 * Math.max(...getLight(20)));
    // The water has room for 14 streaks.
    expect(getLight(20).length).toBeLessThanOrEqual(14);
  });

  it("has gulls by day", () => {
    expect([...getNames(watch({ clock: 12 }))].join()).toMatch(/gull/);
  });
});
