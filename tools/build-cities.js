// Makes src/places/cities.json, once: the places that the globe can name, the most important first, each with its time zone.
// The source is GeoNames (CC BY 4.0): download https://download.geonames.org/export/dump/cities1000.zip and unzip it into
// tools/data/geonames/.
//
//   node tools/build-cities.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE = new URL("data/geonames/cities1000.txt", import.meta.url);
const OUT = new URL("../src/places/cities.json", import.meta.url);
const BIG_CITY = 100_000;
// Where no big city stands, the biggest place of each field of so many degrees is there, so also the far north has names.
const FIELD_DEGREES = 1.5;
// A capital says more on a map than another city of its size.
const CAPITAL_WEIGHT = 3;
// A part of a city, and a place that nobody lives in any more.
const LEFT_OUT = ["PPLX", "PPLQ", "PPLH", "PPLW"];

function readPlace(line) {
  const cells = line.split("\t");
  const people = Number(cells[14]);
  return {
    name: cells[1],
    latitude: Number(Number(cells[4]).toFixed(2)),
    longitude: Number(Number(cells[5]).toFixed(2)),
    kind: cells[7],
    people,
    weight: cells[7] === "PPLC" ? people * CAPITAL_WEIGHT : people,
    zone: cells[17],
  };
}

function pickBiggestOfEachField(places) {
  const biggest = new Map();
  for (const place of places) {
    const row = Math.floor(place.latitude / FIELD_DEGREES);
    const column = Math.floor(place.longitude / FIELD_DEGREES);
    const field = `${row} ${column}`;
    if (place.people > (biggest.get(field)?.people ?? -1)) {
      biggest.set(field, place);
    }
  }
  return biggest.values();
}

const lines = (await fs.readFile(SOURCE, "utf8")).trim().split("\n");
const all = lines.map(readPlace).filter(({ kind }) => !LEFT_OUT.includes(kind));
const big = all.filter(({ people }) => people >= BIG_CITY);
const places = [...new Set([...big, ...pickBiggestOfEachField(all)])];
places.sort((a, b) => b.weight - a.weight);

// The zones stand once, and each place has the number of its zone.
const zones = [...new Set(places.map(({ zone }) => zone))].sort();
const rows = places.map(({ name, latitude, longitude, zone }) =>
  JSON.stringify([name, latitude, longitude, zones.indexOf(zone)]),
);
await fs.writeFile(
  OUT,
  `{"zones":${JSON.stringify(zones)},\n"places":[\n${rows.join(",\n")}\n]}\n`,
);
console.log(`Wrote ${places.length} places to ${fileURLToPath(OUT)}`);
