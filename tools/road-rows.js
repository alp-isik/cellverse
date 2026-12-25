// What the lists of road cameras share. A row is [id, name, spot, latitude, longitude], see src/cameras/roads/roads.js.
import fs from "node:fs/promises";
import { readPlaces } from "../src/places/places.js";
import { findNearest, toPoints, toSpherePoint } from "../src/globe/sphere.js";

// Two dots closer than this would show one place twice.
const APART_KM = 1.5;
// A town with so many thousand people gives its name to what lies so near. Further out the nearest place does, also a small one.
const TOWN_THOUSANDS = 5;
const TOWN_KM = 8;
const PLACE_KM = 25;

const readList = async (file) =>
  readPlaces(
    JSON.parse(await fs.readFile(new URL(`../src/places/${file}`, import.meta.url), "utf8")),
  );
const places = [...(await readList("big-places.json")), ...(await readList("small-places.json"))];
const towns = places.filter(({ thousands }) => thousands >= TOWN_THOUSANDS);
const [placePoints, townPoints] = [places, towns].map(toPoints);

// The name of the town or the place at this spot, or null in the wild.
export function nameTown(spot) {
  const town = findNearest(townPoints, spot);
  if (town.km < TOWN_KM) {
    return towns[town.index].name;
  }
  const place = findNearest(placePoints, spot);
  return place.km < PLACE_KM ? places[place.index].name : null;
}

// Keeps a row only when no row before it stands too near. The points are no toPoints(): its short numbers are up to 2 km wrong for two
// places so near.
export function keepApart(rows) {
  const kept = [];
  const points = [];
  for (const row of rows) {
    const [, , , latitude, longitude] = row;
    if (kept.length === 0 || findNearest(points, { latitude, longitude }).km >= APART_KM) {
      kept.push(row);
      points.push(...toSpherePoint(latitude, longitude));
    }
  }
  return kept;
}

// One row on each line, in the order of their numbers, so a change is easy to see.
export async function writeRows(file, rows) {
  const lines = rows
    .toSorted(([a], [b]) => a.localeCompare(b, "en"))
    .map((row) => JSON.stringify(row));
  await fs.writeFile(file, `[\n${lines.join(",\n")}\n]\n`);
}
