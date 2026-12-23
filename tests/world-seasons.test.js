// @vitest-environment jsdom
// The seasons of 42 cities on both sides of the equator, against the meteorological seasons: summer is June to August in the
// north and December to February in the south. The page reads its own files of the climate.

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getPlaceSeasons } from "../src/place/climate.js";
import { place } from "../src/place/place.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { goTo } from "./almanac/world-at.js";

vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));

const placeBefore = { ...place };

beforeAll(() => vi.stubGlobal("fetch", fetchPageFile));
afterAll(() => {
  vi.unstubAllGlobals();
  Object.assign(place, placeBefore);
});

const NORTH =
  "Oslo, Bergen, Tromsø, Reykjavik, London, Dublin, Paris, Lisbon, Madrid, Rome, Athens, Istanbul, Moscow, Yakutsk, " +
  "Vladivostok, Tehran, Beijing, Seoul, Busan, Tokyo, Sapporo, New York, Chicago, San Francisco, Seattle, Anchorage, " +
  "Montreal, St. John's";
const SOUTH =
  "Melbourne, Sydney, Perth, Hobart, Auckland, Wellington, Queenstown, Cape Town, Johannesburg, Buenos Aires, Santiago, " +
  "Punta Arenas, Ushuaia, Stanley";

// The months of the calendar, from 0 (January).
const NORTH_MONTHS = {
  summer: [5, 6, 7],
  autumn: [8, 9, 10],
  winter: [11, 0, 1],
  spring: [2, 3, 4],
};
const SOUTH_MONTHS = {
  summer: [11, 0, 1],
  autumn: [2, 3, 4],
  winter: [5, 6, 7],
  spring: [8, 9, 10],
};

describe.each([
  ["north", NORTH, NORTH_MONTHS],
  ["south", SOUTH, SOUTH_MONTHS],
])("%s of the equator", (_, cities, months) => {
  it.each(cities.split(", "))("%s has summer when its calendar has it", async (city) => {
    const { latitude, longitude } = await goTo(city);
    const seasons = getPlaceSeasons(latitude, longitude);
    const getSeasons = (name) => months[name].map((month) => seasons[month]);
    expect(getSeasons("summer")).toEqual(["summer", "summer", "summer"]);
    // How long the summer is, and if there is a winter, follows the climate. But the year never goes backwards.
    expect(getSeasons("autumn")).not.toContain("spring");
    expect(getSeasons("winter")).not.toContain("summer");
    expect(getSeasons("spring")).not.toContain("autumn");
  });
});
