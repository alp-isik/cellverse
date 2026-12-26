// Makes the two lists of the places of the world, once: src/places/big-places.json, small enough for the start, and
// src/places/small-places.json with all the others, for who comes closer or searches. For the search alone it makes
// src/places/more-names.json: the second names of the large places, and the state of places with the same name in one country.
// The source is GeoNames (CC BY 4.0): download cities1000.zip, alternateNamesV2.zip, admin1CodesASCII.txt and countryInfo.txt from
// https://download.geonames.org/export/dump/ and unzip them into tools/data/geonames/.
//
//   node tools/build-places.js
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { fold } from "../src/search/match.js";

const SOURCE = new URL("data/geonames/", import.meta.url);
const OUT = new URL("../src/places/", import.meta.url);
// A list has every place with so many people. Where none stands, it has the biggest place of each field of so many degrees, so the
// deserts and the far north have names too.
const BIG = { people: 200_000, fieldDegrees: 3 };
const SMALL = { people: 5_000, fieldDegrees: 1.5 };
const CAPITAL = "PPLC";
// A capital says more on a map than another city of its size.
const CAPITAL_WEIGHT = 3;
// A part of a city, and a place that nobody lives in any more.
const LEFT_OUT = ["PPLX", "PPLQ", "PPLH", "PPLW"];
// A place with so many people, or a capital, has its second names: the ones in English and in the main languages of its country. A
// name of more words is an official one that nobody types.
const SECOND_NAMES = { people: 50_000, languages: 3, words: 3 };
// Names that people type, and that GeoNames has without a language: by the number of the place there.
const OTHER_SECOND_NAMES = {
  524901: ["Moskva"],
  702550: ["Lvov"],
  1185241: ["Dacca"],
  1809858: ["Canton"],
  1816670: ["Peking"],
  1838524: ["Pusan"],
};
const IN_LATIN_LETTERS = /^[\p{Script=Latin}\p{Mark}\P{Letter}]+$/u;

function readPlace(cells) {
  const people = Number(cells[14]);
  const isCapital = cells[7] === CAPITAL;
  return {
    id: cells[0],
    name: cells[1],
    latitude: Number(Number(cells[4]).toFixed(2)),
    longitude: Number(Number(cells[5]).toFixed(2)),
    kind: cells[7],
    country: cells[8],
    state: `${cells[8]}.${cells[10]}`,
    people,
    zone: cells[17],
    isCapital,
    weight: isCapital ? people * CAPITAL_WEIGHT : people,
  };
}

function pickBiggestOfEachField(places, fieldDegrees) {
  const biggest = new Map();
  for (const place of places) {
    const row = Math.floor(place.latitude / fieldDegrees);
    const column = Math.floor(place.longitude / fieldDegrees);
    const field = `${row} ${column}`;
    if (place.people > (biggest.get(field)?.people ?? -1)) {
      biggest.set(field, place);
    }
  }
  return [...biggest.values()];
}

function pick(places, { people, fieldDegrees }) {
  const important = places.filter((place) => place.isCapital || place.people >= people);
  return new Set([...important, ...pickBiggestOfEachField(places, fieldDegrees)]);
}

const sortByWeight = (places) => [...places].sort((a, b) => b.weight - a.weight);

// The most important place first. Each column stands on its own, because that packs to half the size. A region is a time zone in a
// country, and each place has the number of its region.
async function writePlaces(name, sorted) {
  const getRegion = ({ zone, country }) => `${zone} ${country}`;
  const regions = [...new Set(sorted.map(getRegion))].sort();
  const numbers = new Map(regions.map((region, number) => [region, number]));
  const columns = {
    regions: regions.map((region) => region.split(" ")),
    names: sorted.map((place) => place.name),
    latitudes: sorted.map((place) => place.latitude),
    longitudes: sorted.map((place) => place.longitude),
    regionNumbers: sorted.map((place) => numbers.get(getRegion(place))),
    thousands: sorted.map((place) => Math.round(place.people / 1000)),
    capitals: sorted.flatMap((place, index) => (place.isCapital ? [index] : [])),
  };
  await write(name, columns);
}

async function write(name, columns) {
  const lines = Object.entries(columns).map(([key, list]) => `"${key}":${JSON.stringify(list)}`);
  const file = new URL(name, OUT);
  await fs.writeFile(file, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`Wrote ${fileURLToPath(file)}`);
}

async function readRows(name) {
  const text = await fs.readFile(new URL(name, SOURCE), "utf8");
  const lines = text.trim().split("\n");
  return lines.filter((line) => !line.startsWith("#")).map((line) => line.split("\t"));
}

// "nb-NO" and "nb" are the same here. A language with three letters is small, or writes its Latin letters only for teachers.
async function readLanguages() {
  const rows = await readRows("countryInfo.txt");
  return new Map(
    rows.map((cells) => {
      const spoken = cells[15].split(",").map((language) => language.split("-")[0]);
      const main = spoken.slice(0, SECOND_NAMES.languages).filter(({ length }) => length === 2);
      return [cells[0], new Set(["en", ...main])];
    }),
  );
}

// Gives the second names of each place, by its id. The search finds the start of a name and forgives accents, so a name that adds
// nothing for it stays out: "Oslo" next to "Oslo kommune".
async function readSecondNames(places) {
  const languages = await readLanguages();
  const wanted = new Map(places.map((place) => [place.id, place]));
  const found = new Map(Object.entries(OTHER_SECOND_NAMES));
  const lines = createInterface({
    input: createReadStream(new URL("alternateNamesV2.txt", SOURCE)),
  });
  for await (const line of lines) {
    const [, id, language, name, , , isSlang] = line.split("\t");
    const isSpoken = languages.get(wanted.get(id)?.country)?.has(language);
    if (isSpoken && isSlang !== "1" && IN_LATIN_LETTERS.test(name)) {
      found.set(id, [...(found.get(id) ?? []), name]);
    }
  }
  for (const [id, names] of found) {
    const kept = [];
    for (const name of names.sort((a, b) => a.length - b.length)) {
      const key = fold(name);
      const known = [wanted.get(id).name, ...kept].map(fold);
      const saysNothingNew = known.some(
        (other) => other.startsWith(key) || key.startsWith(`${other} `),
      );
      if (!saysNothingNew && key.split(" ").length <= SECOND_NAMES.words) {
        kept.push(name);
      }
    }
    found.set(id, kept);
  }
  return found;
}

// sorted: all places in the order of the two lists, because a place is its number in them.
async function writeMoreNames(sorted) {
  const isLarge = ({ isCapital, people }) => isCapital || people >= SECOND_NAMES.people;
  const secondNames = await readSecondNames(sorted.filter(isLarge));
  const named = sorted.flatMap(({ id }, index) => (secondNames.get(id)?.length > 0 ? [index] : []));

  const stateNames = new Map(
    (await readRows("admin1CodesASCII.txt")).map(([id, name]) => [id, name]),
  );
  const getKey = ({ name, country }) => `${fold(name)} ${country}`;
  const twins = Map.groupBy(sorted, getKey);
  const alike = sorted.flatMap((place, index) =>
    twins.get(getKey(place)).length > 1 && stateNames.has(place.state) ? [index] : [],
  );
  const states = [...new Set(alike.map((index) => sorted[index].state))].sort();
  const numbers = new Map(states.map((state, number) => [state, number]));
  await write("more-names.json", {
    named,
    secondNames: named.map((index) => secondNames.get(sorted[index].id)),
    states: states.map((state) => stateNames.get(state)),
    alike,
    stateNumbers: alike.map((index) => numbers.get(sorted[index].state)),
  });
}

const all = (await readRows("cities1000.txt"))
  .map(readPlace)
  .filter(({ kind }) => !LEFT_OUT.includes(kind));
const big = pick(all, BIG);
const small = pick(all, SMALL).difference(big);
const lists = [sortByWeight(big), sortByWeight(small)];
await writePlaces("big-places.json", lists[0]);
await writePlaces("small-places.json", lists[1]);
await writeMoreNames(lists.flat());
