// @vitest-environment jsdom
// What happens in the view of Oslo from Ekeberg, and when: the lights of the homes and offices, the boats, the snow of a
// spring, and where the moon stands.

import { describe, expect, it } from "vitest";
import { getFloodLight, getLights } from "../src/painted/cities/city-life.js";
import { DAY_SECONDS } from "../src/painted/engine/math.js";
import { getUsualSnow } from "../src/painted/season-stage.js";
import list from "../src/painted/views/ekeberg/fine/sprites.json";
import lamps from "../src/painted/views/ekeberg/lamps.json";
import { makeLife } from "../src/painted/views/ekeberg/life.js";
import { getMoon } from "../src/world/sky/almanac.js";
import { getMoonPlace } from "../src/world/sky/moon.js";
import { isInside } from "./street-lamps.js";
import { getNames, watchLife } from "./watch-life.js";

const SUMMER = { at: 1 };
const WINTER = { at: 3.6 };
const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 60, step: 4, season: SUMMER, ...options });

describe("the lights of Oslo", () => {
  const WEDNESDAY = 20803 * DAY_SECONDS;
  const at = (clock, days = 0) => getLights(clock, WEDNESDAY + (days + clock / 24) * DAY_SECONDS);

  it("are on in most homes in the evening, and in few after midnight", () => {
    const [evening] = at(20);
    expect(evening).toBeGreaterThan(0.6);
    expect(at(23)[0]).toBeLessThan(evening);
    expect(at(1)[0]).toBeLessThan(0.15);
    expect(at(3)[0]).toBeLessThan(at(1)[0]);
    expect(at(7)[0]).toBeGreaterThan(at(5)[0]);
  });

  it("are on in the offices by day, on some floors in the evening, and nearly nowhere at the weekend", () => {
    expect(at(16)[1]).toBeGreaterThan(0.7);
    expect(at(21)[1]).toBeLessThan(0.3);
    expect(at(21)[1]).toBeGreaterThan(0);
    // Three days later it is Saturday.
    expect(at(16, 3)[1]).toBeLessThan(0.3 * at(16)[1]);
  });

  it("shine through the glass of the Opera until midnight, and are dim after 1", () => {
    expect(at(23)[2]).toBe(1);
    expect(at(2)[2]).toBeLessThan(0.5);
    expect(getFloodLight(2)).toBeLessThan(0.5);
  });

  it("never jump, so one window after the other goes on or off", () => {
    for (let clock = 0.05; clock < 24; clock += 0.05) {
      at(clock).forEach((share, i) =>
        expect(Math.abs(share - at(clock - 0.05)[i])).toBeLessThan(0.06),
      );
    }
  });
});

describe("the fjord under Ekeberg", () => {
  const SMALL_BOATS = ["sail", "oldSail", "motorboat"];

  const BOATS = [...SMALL_BOATS, "islandBoatLeft", "islandBoatRight"];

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

  it("lets every boat go on without a jump, and leave outside the picture or behind the Opera", () => {
    const { moments } = watch({ clock: 13, step: 1 });
    // The Opera stands from this column on.
    const OPERA = 225;
    for (const name of BOATS) {
      moments.slice(1).forEach((moment, i) => {
        const now = moment.find(({ piece }) => piece === name);
        const before = moments[i].find(({ piece }) => piece === name);
        if (now && before) {
          expect(Math.abs(now.x - before.x), name).toBeLessThan(5);
        } else if (before) {
          expect(before.x < 0 || before.x > OPERA, `${name} at ${before.x}`).toBe(true);
        }
      });
    }
  });

  it("never has 2 boats at a time, so they cannot meet", () => {
    const { moments } = watch({ clock: 13, minutes: 180, step: 5 });
    for (const moment of moments) {
      expect(moment.filter(({ piece }) => BOATS.includes(piece)).length).toBeLessThan(2);
    }
  });

  it("sends an island boat by day also in winter, and none in the middle of the night", () => {
    const isOut = (options) => [...getNames(watch(options))].some((name) => /^island/.test(name));
    expect(isOut({ clock: 11, season: WINTER })).toBe(true);
    expect(isOut({ clock: 2 })).toBe(false);
  });
});

describe("the snow in Oslo", () => {
  // The mean of each month in Oslo, in °C (ERA5).
  const OSLO = [-3.9, -2.2, 1.7, 6.6, 12.1, 15.8, 18.6, 16.4, 12.9, 7.4, 2.8, -1.3];
  // Rain and snow of each month, in mm.
  const RAIN = [60, 45, 50, 50, 60, 75, 85, 95, 85, 90, 85, 65];

  it("lies deep in January, melts in March, and is gone in the middle of April", () => {
    expect(getUsualSnow(OSLO, RAIN, 0.5)).toBe(1);
    const march = getUsualSnow(OSLO, RAIN, 2.8);
    expect(march).toBeLessThan(1);
    expect(march).toBeGreaterThan(0);
    expect(getUsualSnow(OSLO, RAIN, 3.5)).toBe(0);
  });
});

describe("the moon over a real place", () => {
  // Oslo near an equinox: the sun is highest at 12.
  const TIMES = { solarNoon: 12, latitude: 59.9, declination: 0 };
  // The moments of the phases in the spring of 2026.
  const NEW_MOON = getMoon(new Date("2026-03-19T01:23Z"));
  const FIRST_QUARTER = getMoon(new Date("2026-03-25T19:18Z"));
  const FULL_MOON = getMoon(new Date("2026-04-02T02:12Z"));

  it("stands with the sun when it is new, and in the south at midnight when it is full", () => {
    const { height, azimuth } = getMoonPlace(12, TIMES, NEW_MOON);
    expect(height).toBeCloseTo(30, -1);
    expect(azimuth).toBeCloseTo(180, -1);
    const midnight = getMoonPlace(0, TIMES, FULL_MOON);
    expect(midnight.height).toBeGreaterThan(20);
    expect(midnight.azimuth).toBeCloseTo(180, -1);
  });

  it("stands in the south at sunset when it is half and grows", () => {
    expect(getMoonPlace(18, TIMES, FIRST_QUARTER).azimuth).toBeCloseTo(180, -1.5);
  });
});

describe("the street lamps", () => {
  // The roadway beside the front basin, on the painted sheet.
  const ROAD = [
    [860, 646],
    [925, 631.5],
    [985, 612],
    [1022, 602],
    [1100, 600],
    [1180, 591],
    [1180, 616],
    [1130, 626],
    [1060, 643],
    [960, 648],
    [860, 660],
  ];

  it("stand beside the road, and not on it", () => {
    const onRoad = lamps.filter(({ x, foot }) => isInside([x, foot], ROAD));
    expect(onRoad).toEqual([]);
    expect(isInside([1030, 606], ROAD)).toBe(true);
  });

  it("get smaller with the distance along the road", () => {
    const heights = lamps.filter(({ water }) => !water).map(({ foot, top }) => foot - top);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
  });
});
