// What the lists of road cameras share. A row is [id, name, spot, latitude, longitude], see src/cameras/roads/roads.js.
import fs from "node:fs/promises";
import { readPlaces } from "../src/places/places.js";
import { DEGREES, EARTH_KM, findNearest, toPoints, toSpherePoint } from "../src/globe/sphere.js";

// Two cameras closer than this stand on one spot, and it shows both only when they look different ways.
const SPOT_KM = 0.1;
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

// The second view of a spot stands this far to the east of the first, or its dot would hide under the other one.
const BESIDE_KM = 0.11;

function moveBeside([id, name, spot], [, , , latitude, longitude]) {
  const degrees = BESIDE_KM / (EARTH_KM * DEGREES * Math.cos(latitude * DEGREES));
  return [id, name, spot, latitude, Number((longitude + degrees).toFixed(4))];
}

// Of the cameras of a source the ones for its list. found: { row, way }, the best ones first. way: where it looks, or null when the
// source does not tell. inTheApp: the cameras of other lists. A camera of the list of today stays, also when the source has it no more,
// so no address gets lost. To take one out, delete its row in the file too.
export async function pickRows(file, found, inTheApp = []) {
  const today = JSON.parse(await fs.readFile(file, "utf8"));
  const views = new Map(found.map((view) => [view.row[0], view]));
  const ofToday = today.map((row) => views.get(row[0]) ?? { row, way: null });
  const idsOfToday = new Set(today.map(([id]) => id));
  const others = found.filter(({ row: [id] }) => !idsOfToday.has(id));
  const points = [...toPoints(inTheApp)];
  const spots = inTheApp.map(() => ({ isFull: true }));
  const findSpot = ([, , , latitude, longitude]) => {
    const { index, km } = findNearest(points, { latitude, longitude });
    return km < SPOT_KM ? spots[index] : null;
  };
  const keep = (row, spot) => {
    spots.push(spot);
    points.push(...toSpherePoint(row[3], row[4]));
  };
  for (const { row, way } of [...ofToday, ...others]) {
    const spot = findSpot(row);
    if (spot === null) {
      keep(row, { row, way, isFull: false });
    } else if (!spot.isFull && way && spot.way && way !== spot.way) {
      const beside = moveBeside(row, spot.row);
      if (findSpot(beside) === null) {
        spot.isFull = true;
        keep(beside, { row: beside, isFull: true });
      }
    }
  }
  return spots.filter(({ row }) => row).map(({ row }) => row);
}

// One row on each line, in the order of their numbers, so a change is easy to see.
export async function writeRows(file, rows) {
  const lines = rows
    .toSorted(([a], [b]) => a.localeCompare(b, "en"))
    .map((row) => JSON.stringify(row));
  await fs.writeFile(file, `[\n${lines.join(",\n")}\n]\n`);
}
