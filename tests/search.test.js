// The search: what comes first for what someone types.
import { expect, test } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import bigColumns from "../src/places/big-places.json";
import smallColumns from "../src/places/small-places.json";
import moreColumns from "../src/places/more-names.json";
import { createPlaces, readPlaces } from "../src/places/places.js";
import {
  renewEntry,
  toCameraEntry,
  toCountryEntries,
  toPlaceEntry,
} from "../src/search/entries.js";
import { findBest, fold } from "../src/search/match.js";

const world = createPlaces(
  readPlaces(bigColumns),
  async () => readPlaces(smallColumns),
  async () => moreColumns,
);
await world.addSmall();
await world.addMoreNames();
const places = world.all;
const entries = [
  ...toCountryEntries(places),
  ...places.map(toPlaceEntry),
  ...CAMERAS_OF_FINLAND.map(toCameraEntry),
];
const findFirst = (text) => {
  const [first] = findBest(entries, text, 1);
  return first === undefined ? null : `${first.name}, ${first.detail}`;
};

test("accents and other letters do not matter", () => {
  expect(fold("Tromsø")).toBe("tromso");
  expect(fold("Xi’an")).toBe("xian");
  expect(fold("  İzmir ")).toBe("izmir");
  expect(fold("Aix-en-Provence")).toBe("aix en provence");
});

test.each([
  ["oslo", "Oslo, Norway"],
  ["tromso", "Tromsø, Norway"],
  ["Zurich", "Zürich, Switzerland"],
  ["sao pau", "São Paulo, Brazil"],
  ["new york", "New York City, United States"],
  ["paris", "Paris, France"],
  ["paris united states", "Paris, Texas, United States"],
  ["paris tennessee", "Paris, Tennessee, United States"],
  ["bergen nor", "Bergen, Norway"],
  ["norway", "Norway, Country"],
  ["japa", "Japan, Country"],
  ["turkey", "Türkiye, Country"],
  ["usa", "United States, Country"],
  ["holland", "Netherlands, Country"],
])("%s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test.each([
  ["Cologne", "Köln, Germany"],
  ["Göteborg", "Gothenburg, Sweden"],
  ["København", "Copenhagen, Denmark"],
  ["Firenze", "Florence, Italy"],
  ["Bombay", "Mumbai, India"],
  ["bombay india", "Mumbai, India"],
  ["Kiev", "Kyiv, Ukraine"],
  ["München", "Munich, Germany"],
  ["Praha", "Prague, Czechia"],
  ["Calcutta", "Kolkata, India"],
  ["Saigon", "Ho Chi Minh City, Vietnam"],
  ["Ulaanbaatar", "Ulan Bator, Mongolia"],
  ["Peking", "Beijing, China"],
  ["Milano", "Milan, Italy"],
  ["Moskva", "Moscow, Russia"],
  ["Colonge", "Köln, Germany"],
])("a second name finds the place: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test("places with the same name in one country say their state, and only these", () => {
  const paris = findBest(entries, "paris", 7).filter(({ name }) => name === "Paris");
  expect(paris[0].detail).toBe("France");
  const others = paris.slice(1).map(({ detail }) => detail);
  expect(others).toContain("Texas, United States");
  expect(new Set(others).size).toBe(others.length);
  expect(findFirst("chicago")).toBe("Chicago, United States");
});

test("the second names can come after the entry of their place", () => {
  const place = { name: "Köln", country: "DE", thousands: 1000 };
  const early = toPlaceEntry(place);
  place.secondNames = ["Cologne"];
  const [country] = toCountryEntries([place]);
  expect(findBest([renewEntry(early)], "cologne", 1)).toHaveLength(1);
  expect(renewEntry(country)).toBe(country);
});

test.each([
  ["olso", "Oslo, Norway"],
  ["helsnki", "Helsinki, Finland"],
  ["reykjavk", "Reykjavík, Iceland"],
  ["bracelona", "Barcelona, Spain"],
  ["amsterdan", "Amsterdam, Netherlands"],
  ["autralia", "Australia, Country"],
])("a typing mistake is forgiven: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test("a camera is found by its town, and by its spot", () => {
  const names = findBest(entries, "rovaniemi", 7).map(({ camera }) => camera?.id);
  expect(names[0]).toBeUndefined();
  expect(names).toContain("rovaniemi-napapiiri");
  expect(findBest(entries, "napapiiri", 1)[0].camera.id).toBe("rovaniemi-napapiiri");
});

test("a country has the clock of its capital, and its name fits in a sentence", () => {
  const [{ place, spot }] = findBest(entries, "united states", 1);
  expect(place).toMatchObject({ name: "the United States", zone: "America/New_York" });
  expect(spot).toBe("Washington");
});

test("nothing typed, or nothing like it, finds nothing", () => {
  expect(findBest(entries, "  ", 7)).toEqual([]);
  expect(findBest(entries, "qqqqxxxx", 7)).toEqual([]);
  expect(findBest(entries, "<b>", 7).length).toBeLessThanOrEqual(7);
});

test("a name that begins with a small word begins large in its line, and is found by it", () => {
  const eibsee = { id: "eibsee", name: "the Eibsee", spot: "A lake under the Zugspitze" };
  const [entry] = findBest([toCameraEntry(eibsee)], "the eibsee", 1);
  expect(entry.name).toBe("The Eibsee");
});
