// What the lists of road cameras share. A row is [id, name, spot, latitude, longitude], see src/cameras/roads/roads.js.
import fs from "node:fs/promises";
import { readPlaces } from "../src/places/places.js";
import { findNearest, toPoints, toSpherePoint } from "../src/globe/sphere.js";

// How far apart the cameras of a list stand, in kilometers. Each one stands for another place:
const APART_KM = 1.5;
const APART_IN_TOWN_KM = 0.7;
// Nearer than this, the globe has no room for both dots, also not from the nearest height.
export const APART_AT_LEAST_KM = 0.55;
// The streets of a city, where the next corner is another view.
export const APART_IN_STREETS_KM = 0.35;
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

// Keeps a row only when no row before it stands nearer than km, and no camera that is in the app already. A list can name one picture
// twice: the first counts.
export function keepApart(rows, inTheApp = [], km = APART_KM) {
  const points = [...toPoints(inTheApp)];
  const ids = new Set();
  return rows.filter(([id, , , latitude, longitude]) => {
    const isNew = !ids.has(id) && findNearest(points, { latitude, longitude }).km >= km;
    ids.add(id);
    if (isNew) {
      points.push(...toSpherePoint(latitude, longitude));
    }
    return isNew;
  });
}

const toSpot = ([, , , latitude, longitude]) => ({ latitude, longitude });
const isInTown = (row) => findNearest(townPoints, toSpot(row)).km < TOWN_KM;

// The same, and then more of them in the towns, where the next street is another place.
export function keepMoreInTowns(rows, inTheApp = []) {
  const kept = keepApart(rows, inTheApp);
  const others = [...inTheApp, ...kept.map(toSpot)];
  return [...kept, ...keepApart(rows.filter(isInTown), others, APART_IN_TOWN_KM)];
}

// One row on each line, in the order of their numbers, so a change is easy to see.
export async function writeRows(file, rows) {
  const lines = rows
    .toSorted(([a], [b]) => a.localeCompare(b, "en"))
    .map((row) => JSON.stringify(row));
  await fs.writeFile(file, `[\n${lines.join(",\n")}\n]\n`);
}
