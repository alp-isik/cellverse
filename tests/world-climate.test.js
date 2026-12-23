// @vitest-environment jsdom
// The seasons of real places on real days: snow, ice, leaves, the dry season and high water, against the climate normals of
// their weather services. The page reads its own files of the climate and the land.

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { place } from "../src/place/place.js";
import { weather } from "../src/world/weather/weather.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { getSavedWater, getWorldAt, goTo } from "./almanac/world-at.js";

vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));
vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: () => true,
  isPaintedReady: () => true,
  isPaintedThere: () => true,
}));
vi.mock("../src/place/osm-water.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getOsmWaterAt: (latitude, longitude) => getSavedWater(latitude, longitude),
}));

const placeBefore = { ...place };

beforeAll(() => vi.stubGlobal("fetch", fetchPageFile));
afterAll(() => {
  vi.unstubAllGlobals();
  Object.assign(place, placeBefore);
  setShownTimeZone(null);
});

async function getLook(city, date) {
  await goTo(city);
  return getWorldAt(date + "T12:00Z").look;
}

describe("snow on the ground", () => {
  it.each([
    ["Oslo", "2026-02-10"],
    ["Tromsø", "2026-03-10"],
    ["Moscow", "2026-02-01"],
    ["Zermatt", "2026-01-20"],
    ["Longyearbyen", "2026-04-20"],
    ["McMurdo", "2026-07-01"],
  ])("covers %s on %s", async (city, date) => {
    expect((await getLook(city, date)).snow).toBeGreaterThan(0.7);
  });

  it.each([
    ["Oslo", "2026-07-01"],
    ["Singapore", "2026-12-22"],
    ["Sydney", "2026-07-20"],
    ["Cairo", "2026-01-10"],
    ["Utqiagvik", "2026-07-20"],
    ["London", "2026-04-20"],
    ["Ushuaia", "2026-01-10"],
  ])("does not lie in %s on %s", async (city, date) => {
    expect((await getLook(city, date)).snow).toBe(0);
  });

  it.each([
    // The last snow that can be measured falls on 2 April on average (National Weather Service, weather.gov/lot/snowclimatology).
    ["Chicago", "2026-04-28"],
    // 0.5 inch of snow in all of November, and 0.4 in April (NOAA normals 1991-2020, Central Park).
    ["New York", "2026-11-10"],
  ])("does not lie in %s on %s", async (city, date) => {
    expect((await getLook(city, date)).snow).toBeLessThan(0.1);
  });

  // 12 days with snow in a mean January, and 20 cm of it (Icelandic Meteorological Office, in Wikipedia "Reykjavík").
  it("lies in Reykjavik on some days of January", async () => {
    expect((await getLook("Reykjavik", "2026-01-15")).snow).toBeGreaterThan(0);
  });

  // The ground is white one day and green the next.
  it.each([
    ["Oslo", "2026-04-30", "2026-05-01"],
    ["Moscow", "2026-04-30", "2026-05-01"],
    ["Seoul", "2026-03-31", "2026-04-01"],
  ])("melts in %s over more than one night", async (city, before, after) => {
    const [last, next] = [await getLook(city, before), await getLook(city, after)];
    expect(last.snow - next.snow).toBeLessThan(0.25);
  });
});

describe("the snow that lies today", () => {
  afterEach(() => {
    weather.snowDepth = null;
    vi.useRealTimers();
  });

  // depth: in m, from the weather service.
  async function getSnow(city, date, depth, today = date) {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(today + "T12:00Z") });
    weather.snowDepth = depth;
    return (await getLook(city, date)).snow;
  }

  // now, shown: moments. depth: as above.
  async function getSnowInOslo(now, shown, depth) {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
    weather.snowDepth = depth;
    await goTo("Oslo");
    return getWorldAt(shown, "Europe/Oslo").look.snow;
  }

  it("is the snow of the weather service, not the one of the calendar", async () => {
    expect(await getSnow("Oslo", "2026-12-22", 0)).toBe(0);
    expect(await getSnow("Oslo", "2026-12-22", 0.2)).toBe(1);
    expect(await getSnow("London", "2026-01-20", 0.06)).toBeGreaterThan(0.5);
  });

  it("is a thin white with 2 cm", async () => {
    const thin = await getSnow("Oslo", "2026-12-22", 0.02);
    expect(thin).toBeGreaterThan(0.2);
    expect(thin).toBeLessThan(0.5);
  });

  it("stays on the mountains over a town without snow", async () => {
    expect(await getSnow("Zermatt", "2026-03-20", 0)).toBeGreaterThan(0.2);
  });

  it("is the usual snow while it is not known, and on a day that the visitor picks", async () => {
    expect(await getSnow("Oslo", "2026-02-10", null)).toBeGreaterThan(0.7);
    expect(await getSnow("Oslo", "2026-02-10", 0, "2026-07-01")).toBeGreaterThan(0.7);
  });

  // It is 08:00 in Oslo, and the visitor moves the hour.
  it.each([
    ["00:00", "2026-12-22T23:00Z"],
    ["20:30", "2026-12-23T19:30Z"],
    ["23:59", "2026-12-23T22:59Z"],
  ])("stays the same all day, also at %s", async (_, shown) => {
    expect(await getSnowInOslo("2026-12-23T07:00Z", shown, 0)).toBe(0);
    expect(await getSnowInOslo("2026-12-23T07:00Z", shown, 0.2)).toBe(1);
  });

  it("turns into the usual snow over some days, and not at midnight", async () => {
    const usual = await getSnowInOslo("2026-12-23T07:00Z", "2026-12-24T11:00Z", null);
    expect(usual).toBeGreaterThan(0.3);
    let before = 0;
    for (let hours = 0; hours <= 96; hours++) {
      const shown = new Date(Date.UTC(2026, 11, 23, 22 + hours)).toISOString();
      const snow = await getSnowInOslo("2026-12-23T07:00Z", shown, 0);
      expect(snow - before, shown).toBeLessThan(0.05);
      before = snow;
    }
    expect(before).toBeGreaterThan(0.9 * usual);
  });
});

describe("a year", () => {
  it.each(["Oslo", "Berlin", "Astana", "Zermatt", "Seoul", "Chicago", "Queenstown"])(
    "goes from day to day without a jump in %s",
    async (city) => {
      await goTo(city);
      let before = getWorldAt("2026-01-01T12:00Z").look;
      for (let day = 1; day <= 365; day++) {
        const { look } = getWorldAt(new Date(Date.UTC(2026, 0, 1 + day, 12)).toISOString());
        for (const part of ["snow", "ice", "fallen", "bare"]) {
          expect([part, day, Math.abs(look[part] - before[part]) < 0.4]).toEqual([part, day, true]);
        }
        before = look;
      }
    },
  );
});

describe("ice", () => {
  it.each([
    ["Harbin", "2026-01-20", true],
    ["Listvyanka", "2026-03-01", true],
    ["Utqiagvik", "2026-03-01", true],
    ["Leh", "2026-01-20", true],
    ["Murmansk", "2026-02-10", false],
    ["Nuuk", "2026-02-10", false],
    ["Oslo", "2026-02-10", false],
    ["Zurich", "2026-02-01", false],
    ["Utqiagvik", "2026-08-20", false],
  ])("of %s on %s: %s", async (city, date, isFrozen) => {
    const { ice } = await getLook(city, date);
    expect(ice > 0.5).toBe(isFrozen);
  });

  it("is gone from the lake of Chicago at the end of April", async () => {
    expect((await getLook("Chicago", "2026-04-28")).ice).toBe(0);
  });
});

describe("leaves", () => {
  it.each([
    ["Oslo", "2026-06-10", false],
    ["London", "2026-07-10", false],
    ["London", "2026-01-20", true],
    ["Oslo", "2026-11-25", true],
    ["Queenstown", "2026-07-10", true],
  ])("have fallen in %s on %s: %s", async (city, date, isBare) => {
    expect((await getLook(city, date)).fallen > 0.5).toBe(isBare);
  });

  it.each([
    ["Oslo", "2026-10-05"],
    ["Montreal", "2026-10-08"],
    ["Kyoto", "2026-11-20"],
  ])("are yellow in %s on %s", async (city, date) => {
    const { turned, fallen } = await getLook(city, date);
    expect(turned).toBeGreaterThan(0.5);
    expect(fallen).toBeLessThan(0.75);
  });

  it.each([
    // The first leaf of the silver birch comes around 22 April (Nature's Calendar, Woodland Trust: 5 April 2024 was 17 days
    // early), and the one of the oak later.
    ["London", "2026-03-05"],
    ["Paris", "2026-03-05"],
    ["Berlin", "2026-04-02"],
  ])("are not out in %s on %s", async (city, date) => {
    expect((await getLook(city, date)).fallen).toBeGreaterThan(0.5);
  });

  // The bush and the parks there are green all year: gums, figs and laurels.
  it.each([
    ["Sydney", "2026-07-20"],
    ["Auckland", "2026-07-20"],
    ["Cape Town", "2026-07-20"],
    ["Hong Kong", "2026-01-10"],
  ])("stay green in %s on %s", async (city, date) => {
    const { turned } = await getLook(city, date);
    expect(turned).toBeLessThan(0.3);
  });

  // A view with no painting of bare trees shows twigs by it, and the sea of a beach gets grey green.
  it.each([
    ["Skagen", "2026-01-15", true],
    ["Galway", "2026-02-10", true],
    ["Skagen", "2026-07-12", false],
    ["Singapore", "2026-01-15", false],
  ])("are only twigs in %s on %s: %s", async (city, date, isBare) => {
    expect((await getLook(city, date)).bare > 0.9).toBe(isBare);
  });
});

describe("the wet and the dry season", () => {
  it.each([
    // The long rains fall from March to May, and the short ones in November.
    ["Nairobi", "2026-05-15", false],
    ["Nairobi", "2026-09-05", true],
    ["Maun", "2026-02-10", false],
    ["Maun", "2026-09-10", true],
    ["Kinshasa", "2026-08-10", true],
    ["Chiang Mai", "2026-09-10", false],
    ["Chiang Mai", "2026-03-10", true],
    ["Los Angeles", "2026-02-10", false],
    ["Los Angeles", "2026-08-10", true],
    ["Santiago", "2026-08-10", false],
    ["Santiago", "2026-02-10", true],
    ["Cusco", "2026-02-10", false],
    ["Cusco", "2026-08-10", true],
    ["Kandy", "2026-06-10", false],
    // The river is highest in June and lowest in October and November.
    ["Manaus", "2026-06-15", false],
    ["Manaus", "2026-10-25", true],
  ])("is dry in %s on %s: %s", async (city, date, isDry) => {
    expect((await getLook(city, date)).dry > 0.5).toBe(isDry);
  });
});
