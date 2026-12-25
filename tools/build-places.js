// Makes the two lists of the places of the world, once: src/places/big-places.json, small enough for the start, and
// src/places/small-places.json with all the others, for who comes closer or searches. The source is GeoNames (CC BY 4.0): download
// https://download.geonames.org/export/dump/cities1000.zip and unzip it into tools/data/geonames/.
//
//   node tools/build-places.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE = new URL("data/geonames/cities1000.txt", import.meta.url);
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

function readPlace(line) {
  const cells = line.split("\t");
  const people = Number(cells[14]);
  const isCapital = cells[7] === CAPITAL;
  return {
    name: cells[1],
    latitude: Number(Number(cells[4]).toFixed(2)),
    longitude: Number(Number(cells[5]).toFixed(2)),
    kind: cells[7],
    country: cells[8],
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

// The most important place first. Each column stands on its own, because that packs to half the size. A region is a time zone in a
// country, and each place has the number of its region.
async function write(name, places) {
  const sorted = [...places].sort((a, b) => b.weight - a.weight);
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
  const lines = Object.entries(columns).map(([key, list]) => `"${key}":${JSON.stringify(list)}`);
  const file = new URL(name, OUT);
  await fs.writeFile(file, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`Wrote ${sorted.length} places to ${fileURLToPath(file)}`);
}

const lines = (await fs.readFile(SOURCE, "utf8")).trim().split("\n");
const all = lines.map(readPlace).filter(({ kind }) => !LEFT_OUT.includes(kind));
const big = pick(all, BIG);
await write("big-places.json", big);
await write("small-places.json", pick(all, SMALL).difference(big));
