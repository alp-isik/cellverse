// What the lists of road cameras share. A row is [id, name, spot, latitude, longitude], see src/cameras/roads/roads.js.
import fs from "node:fs/promises";
import { readPlaces } from "../src/places/places.js";
import { findNearest, toPoints, toSpherePoint } from "../src/globe/sphere.js";

// Two dots closer than this would show one place twice.
const APART_KM = 1.5;
const APART_IN_TOWN_KM = 0.7;
// In a list that shows the streets of a city, the next corner is another view. Nearer than this, the globe has no room for both dots.
const APART_IN_STREETS_KM = 0.35;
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

// Takes a row only when no point stands nearer than this, and adds its own point.
function takeApart(rows, points, km) {
  const kept = [];
  for (const row of rows) {
    const [, , , latitude, longitude] = row;
    if (findNearest(points, { latitude, longitude }).km >= km) {
      kept.push(row);
      points.push(...toSpherePoint(latitude, longitude));
    }
  }
  return kept;
}

// Keeps a row only when no row before it stands too near, and no camera that is in the app already.
export const keepApart = (rows, inTheApp = []) =>
  takeApart(rows, [...toPoints(inTheApp)], APART_KM);

const isInTown = ([, , , latitude, longitude]) =>
  findNearest(townPoints, { latitude, longitude }).km < TOWN_KM;

// The same for the streets of a city: only two cameras on one corner are too near. A list can name one picture twice: the first counts.
export function keepEachCorner(rows, inTheApp = []) {
  const once = [...new Map(rows.toReversed().map((row) => [row[0], row])).values()].toReversed();
  return takeApart(once, [...toPoints(inTheApp)], APART_IN_STREETS_KM);
}

// The same, and then more of them in the towns, where the next street is another place.
export function keepMoreInTowns(rows, inTheApp = []) {
  const kept = keepApart(rows, inTheApp);
  const points = [
    ...toPoints(inTheApp),
    ...kept.flatMap(([, , , latitude, longitude]) => toSpherePoint(latitude, longitude)),
  ];
  return [...kept, ...takeApart(rows.filter(isInTown), points, APART_IN_TOWN_KM)];
}

// One row on each line, in the order of their numbers, so a change is easy to see.
export async function writeRows(file, rows) {
  const lines = rows
    .toSorted(([a], [b]) => a.localeCompare(b, "en"))
    .map((row) => JSON.stringify(row));
  await fs.writeFile(file, `[\n${lines.join(",\n")}\n]\n`);
}
