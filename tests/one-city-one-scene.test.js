// A city has one place, one scene and one weather, whichever way you come to it: the search, a press on the globe, a shared link
// or a button of the page. The search has its cities from another source than the globe.

import fs from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { isClimateFileRead } from "../src/place/climate.js";
import { findCity, toPlainLetters } from "../src/place/geocoding.js";
import { getGridLandAt } from "../src/place/land.js";
import { place } from "../src/place/place.js";
import { findLinkPlace, getShareLink } from "../src/place/share-link.js";
import { START_CITIES } from "../src/place/start-city.js";
import { getKnownCity, loadTowns } from "../src/place/towns.js";
import { getOpenSeaAt } from "../src/place/waves.js";
import { BIG_CITIES } from "../src/world/globe/big-cities.js";
import { getWeatherAddress } from "../src/world/weather/weather-address.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { SEARCH_ANSWERS } from "./almanac/search-answers.js";
import { getWorldAt } from "./almanac/world-at.js";

vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));
vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: () => true,
  isPaintedReady: () => true,
  isPaintedThere: () => true,
  hasPaintedFailed: () => false,
}));
vi.mock("../src/place/osm-water.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getOsmWaterAt: () => null,
}));

const TOWNS_FILE = JSON.parse(fs.readFileSync("public/globe/towns.json", "utf8"));
const PAGE = { origin: "https://example.com", pathname: "/" };
const SAME_TOWN_DEGREES = 0.3;

const toAnswer = ([name, country_code, latitude, longitude, timezone, population]) => ({
  name,
  country: TOWNS_FILE.countries[country_code],
  country_code,
  latitude,
  longitude,
  timezone,
  population,
});

async function fakeFetch(address) {
  const url = new URL(address, PAGE.origin);
  if (url.hostname === "geocoding-api.open-meteo.com") {
    const name = url.searchParams.get("name");
    const results = SEARCH_ANSWERS.filter((answer) => answer[0] === name).map(toAnswer);
    return { ok: true, json: async () => ({ results }) };
  }
  if (address === "globe/towns.json") {
    return { ok: true, json: async () => TOWNS_FILE };
  }
  if (url.origin === PAGE.origin) {
    return fetchPageFile(address);
  }
  return { ok: false, status: 503 };
}

const placeBefore = { ...place };
let pickCity;

beforeAll(async () => {
  vi.stubGlobal("fetch", fakeFetch);
  document.body.innerHTML = `
    <button id="place"><span id="place-text"></span></button>
    <form id="city-search" hidden><input id="city-input"><ul id="city-choices"></ul><span id="city-message"></span></form>
    <span id="weather-line"><svg class="weather-icon"><path></path></svg></span><span id="weather-text"></span>`;
  vi.spyOn(console, "warn").mockImplementation(() => {});
  ({ pickCity } = await import("../src/ui/city-search.js"));
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.assign(place, placeBefore);
  setShownTimeZone(null);
});

// What the page shows after a city is picked: its place, the weather it asks for, and the scene in 4 months.
async function open(city) {
  pickCity(city);
  const { latitude, longitude } = place;
  await vi.waitUntil(
    () =>
      getGridLandAt(latitude, longitude) !== null &&
      isClimateFileRead(latitude, longitude) &&
      getOpenSeaAt(latitude, longitude) !== null,
    { interval: 1 },
  );
  const weather = new URL(getWeatherAddress(place)).searchParams;
  const scenes = ["01", "04", "07", "10"].map((month) => {
    const { view, season } = getWorldAt(`2026-${month}-15T12:00Z`, city.timezone);
    return `${view} in ${season}`;
  });
  return {
    latitude,
    longitude,
    weather: [weather.get("latitude"), weather.get("longitude")],
    scenes,
  };
}

// The town of the list that is this city: there can be more of that name in a country.
async function findPressedTown({ name, country_code, latitude, longitude }) {
  const towns = await loadTowns();
  return towns.find(
    (town) =>
      toPlainLetters(town.name) === toPlainLetters(name) &&
      town.country_code === country_code &&
      Math.hypot(town.latitude - latitude, town.longitude - longitude) < SAME_TOWN_DEGREES,
  );
}

it.each(SEARCH_ANSWERS.map(([name]) => name))("%s is the same from every way", async (name) => {
  const answer = await findCity(name);
  const searched = await open(answer);

  const town = await findPressedTown(answer);
  expect(await open(town), "the town on the globe").toEqual(searched);
  expect(await open(getKnownCity(town)), "a press").toEqual(searched);

  const link = new URL(getShareLink(place, PAGE)).searchParams;
  const linked = await findLinkPlace(name, link.get("near"));
  expect(await open(linked), "a link").toEqual(searched);

  for (const known of [...START_CITIES, ...BIG_CITIES].filter((city) => city.name === name)) {
    expect(await open(known), "a button").toEqual(searched);
  }
});
