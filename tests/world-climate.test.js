// The seasons of real places on real days: snow, ice, leaves, the dry season and high water, against the climate normals of
// their weather services. The page reads its own files of the climate and the land.
// A test with it.fails is a known fault, see world-almanac.test.js.

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { place } from "../src/place/place.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { getSavedWater, getWorldAt, goTo } from "./almanac/world-at.js";

vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));
vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: () => true,
  isPaintedReady: () => true,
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

  it.fails.each([
    // The last snow that can be measured falls on 2 April on average (National Weather Service, weather.gov/lot/snowclimatology).
    ["Chicago", "2026-04-28"],
    // 0.5 inch of snow in all of November, and 0.4 in April (NOAA normals 1991-2020, Central Park).
    ["New York", "2026-11-10"],
  ])("KNOWN: does not lie in %s on %s", async (city, date) => {
    expect((await getLook(city, date)).snow).toBeLessThan(0.1);
  });

  // 12 days with snow in a mean January, and 20 cm of it (Icelandic Meteorological Office, in Wikipedia "Reykjavík").
  it.fails("KNOWN: lies in Reykjavik on some days of January", async () => {
    expect((await getLook("Reykjavik", "2026-01-15")).snow).toBeGreaterThan(0);
  });

  // The ground is white one day and green the next.
  it.fails.each([
    ["Oslo", "2026-04-30", "2026-05-01"],
    ["Moscow", "2026-04-30", "2026-05-01"],
    ["Seoul", "2026-03-31", "2026-04-01"],
  ])("KNOWN: melts in %s over more than one night", async (city, before, after) => {
    const [last, next] = [await getLook(city, before), await getLook(city, after)];
    expect(last.snow - next.snow).toBeLessThan(0.25);
  });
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

  it.fails("KNOWN: is gone from the lake of Chicago at the end of April", async () => {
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

  it.fails.each([
    // The first leaf of the silver birch comes around 22 April (Nature's Calendar, Woodland Trust: 5 April 2024 was 17 days
    // early), and the one of the oak later.
    ["London", "2026-03-05"],
    ["Paris", "2026-03-05"],
    ["Berlin", "2026-04-02"],
  ])("KNOWN: are not out in %s on %s", async (city, date) => {
    expect((await getLook(city, date)).fallen).toBeGreaterThan(0.5);
  });

  // The bush and the parks there are green all year: gums, figs and laurels.
  it.fails.each([
    ["Sydney", "2026-07-20"],
    ["Auckland", "2026-07-20"],
    ["Cape Town", "2026-07-20"],
    ["Hong Kong", "2026-01-10"],
  ])("KNOWN: stay green in %s on %s", async (city, date) => {
    const { turned } = await getLook(city, date);
    expect(turned).toBeLessThan(0.3);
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
