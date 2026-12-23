// The towns that a press on the globe finds, and which one is meant.

import fs from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { START_CITIES } from "../src/place/start-city.js";
import { BIG_CITIES } from "../src/world/globe/big-cities.js";
import { findMeantTown, findNearestTown, getKnownCity, loadTowns } from "../src/place/towns.js";

const FILE = fs.readFileSync("public/globe/towns.json", "utf8");

afterEach(() => {
  vi.unstubAllGlobals();
});

it("asks for the list again after a failure, and then keeps it", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const fakeFetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValue({ ok: true, json: async () => JSON.parse(FILE) });
  vi.stubGlobal("fetch", fakeFetch);
  expect(await loadTowns()).toBe(null);
  const towns = await loadTowns();
  expect(await loadTowns()).toEqual(towns);
  expect(fakeFetch).toHaveBeenCalledTimes(2);
  const reykjavik = towns.find(({ name }) => name === "Reykjavík");
  expect(reykjavik).toMatchObject({
    country: "Iceland",
    country_code: "IS",
    timezone: "Atlantic/Reykjavik",
  });
  // Each one has all that the page needs to show it.
  for (const { name, country, latitude, longitude, timezone, population } of towns) {
    expect(name !== "" && country !== undefined, name).toBe(true);
    expect(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180, name).toBe(true);
    expect(Number.isInteger(population), name).toBe(true);
    expect(timezone, name).toMatch(/^[A-Z]\w+\/[\w/+-]+$/);
  }
  for (const timeZone of new Set(towns.map(({ timezone }) => timezone))) {
    expect(() => new Intl.DateTimeFormat("en", { timeZone }), timeZone).not.toThrow();
  }
});

const near = { name: "Village", country_code: "XX", peopleWithSuburbs: 1000, pixels: 5 };
const big = { name: "Big city", country_code: "XX", peopleWithSuburbs: 5000000, pixels: 9 };
const far = { name: "Far city", country_code: "XX", peopleWithSuburbs: 20000000, pixels: 17 };
const getPixels = ({ pixels }) => pixels;

it("means the big town when it is only a few pixels farther, and never one out of reach", () => {
  expect(findMeantTown([far, big, near], getPixels, 16)).toBe(big);
  expect(findMeantTown([far, { ...big, pixels: 14 }, near], getPixels, 16)).toBe(near);
  expect(findMeantTown([far], getPixels, 16)).toBe(null);
  expect(findNearestTown([far, big, near], getPixels)).toBe(near);
});

// Something else can be there too, like the point of a big city (see ui/globe-target.js).
it("means a town only when it beats the score of what else is there", () => {
  expect(findMeantTown([near, far], getPixels, 16, 0)).toBe(null);
  expect(findMeantTown([near, far], getPixels, 16, 1)).toBe(near);
});

// The city search says Türkiye.
it("has one name for each country, also in the cities that the globe and the menu know", () => {
  const { countries } = JSON.parse(FILE);
  for (const { name, country, country_code } of [...START_CITIES, ...BIG_CITIES]) {
    expect(country, name).toBe(countries[country_code]);
  }
  expect(countries.TR).toBe("Türkiye");
});

it("gives a city that the globe knows as the globe knows it", () => {
  expect(getKnownCity({ name: "Oslo", country_code: "NO" }).admin1).toBe("Oslo");
  expect(getKnownCity(near)).toBe(near);
  // The towns of the file have other coordinates, and less to say. Each painted city wins over its own entry there.
  const { towns } = JSON.parse(FILE);
  for (const city of START_CITIES) {
    expect(towns.some(([name, code]) => name === city.name && code === city.country_code)).toBe(
      true,
    );
    expect(getKnownCity({ name: city.name, country_code: city.country_code })).toBe(city);
  }
});
