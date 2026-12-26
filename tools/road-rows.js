// What the lists of road cameras share. A row is [id, name, spot, latitude, longitude], see src/cameras/roads/roads.js.
import fs from "node:fs/promises";
import path from "node:path";
import { SPOT_KM, findCamerasHere } from "../src/cameras/cameras-here.js";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { readPlaces } from "../src/places/places.js";
import { createCrowd, getGaps } from "../src/globe/dots/dot-gaps.js";
import { cutParts, mixParts } from "../src/globe/dots/dot-parts.js";
import { EARTH_KM, findNearest, toPoints, toSpherePoint } from "../src/globe/sphere.js";

// So many cameras share one dot at most: a visitor goes through them one after the other.
export const MOST_ON_A_SPOT = 6;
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

const toPlace = ([, , , latitude, longitude]) => ({ latitude, longitude });
export const readPlacesOf = async (file) =>
  JSON.parse(await fs.readFile(file, "utf8")).map(toPlace);

// By their numbers, and then mixed, so the first dots of a list do not fill one corner of the map.
const sortRows = (rows) => mixParts(rows.toSorted(([a], [b]) => a.localeCompare(b, "en")));

// For each row the cameras that share its dot, itself too, and if it has the dot: { here, hasDot }. As on the globe: the cameras of the app come first, and then
// the rows, a part after the other.
export function findSpots(inTheApp, rows) {
  const roads = rows.map((row) => ({ id: row[0], ...toPlace(row) }));
  const crowd = createCrowd();
  const lists = [inTheApp, ...cutParts(roads)].map((all) => {
    const points = toPoints(all);
    const gaps = getGaps(points, new Array(all.length).fill(0), crowd.now());
    crowd.add(points);
    return { cameras: { all, points }, gaps, dots: { getGap: (index) => gaps[index] } };
  });
  const gaps = lists.slice(1).flatMap(({ gaps }) => [...gaps]);
  return roads.map((road, i) => ({
    here: findCamerasHere(lists, road),
    hasDot: gaps[i] * EARTH_KM >= SPOT_KM,
  }));
}

// Of the cameras of a source the ones for its list. found: their rows, the best ones first. Cameras within SPOT_KM of another one share its
// dot, at most MOST_ON_A_SPOT with it. First come the rows with a dot of their own, because the app gives the dots in this order.
//
// A camera of the list of today stays, also when the source has it no more, so no address gets lost. To take one out, delete its row in
// the file too. A source can name one picture or one live video twice: the first counts.
// inTheApp: the best cameras of the app, that have a dot before all roads. A camera whose picture is one of them stays out.
// otherList: the places of a list that shows some of the same cameras under other numbers. A camera near one of them stays out.
export async function pickRows(file, found, { inTheApp = [], otherList = [] } = {}) {
  const today = JSON.parse(await fs.readFile(file, "utf8"));
  const newest = new Map(found.toReversed().map((row) => [row[0], row]));
  const ofToday = today.map((row) => newest.get(row[0]) ?? row);
  const idsOfToday = new Set(today.map(([id]) => id));
  const others = toPoints(otherList);
  const country = path.basename(file.pathname ?? file, ".json");
  // The numbers, the pictures and the live videos of a camera, and the ones that the app has.
  const listMarks = (row) => {
    const { fullPicture, video } = getRoadPictures(country, row);
    return [row[0], fullPicture, video].filter(Boolean);
  };
  const taken = new Set([
    ...inTheApp.map(({ fullPicture, view }) => fullPicture ?? view),
    ...ofToday.flatMap(listMarks),
  ]);
  const isNew = (row) => {
    const marks = listMarks(row);
    const isTaken = marks.some((mark) => taken.has(mark));
    marks.forEach((mark) => taken.add(mark));
    return !isTaken && findNearest(others, toPlace(row)).km >= SPOT_KM;
  };
  const rows = [...ofToday, ...found.filter(isNew)];

  const points = [...toPoints(inTheApp)];
  const withDot = [];
  let sharing = [];
  for (const row of rows) {
    if (findNearest(points, toPlace(row)).km < SPOT_KM) {
      sharing.push(row);
    } else {
      withDot.push(row);
      points.push(...toSpherePoint(row[3], row[4]));
    }
  }
  const sort = () => [...sortRows(withDot), ...sortRows(sharing)];
  // One that goes can move a dot, so it looks again until no dot has too many.
  let tooMany;
  do {
    const order = new Map(sharing.map(([id], index) => [id, index]));
    const mayGo = ({ id }) => order.has(id) && !idsOfToday.has(id);
    tooMany = new Set(
      findSpots(inTheApp, sort()).flatMap(({ here }) =>
        here
          .filter(mayGo)
          .toSorted((a, b) => order.get(a.id) - order.get(b.id))
          .slice(Math.max(0, MOST_ON_A_SPOT - here.filter((one) => !mayGo(one)).length))
          .map(({ id }) => id),
      ),
    );
    sharing = sharing.filter(([id]) => !tooMany.has(id));
  } while (tooMany.size > 0);
  return sort();
}

// One row on each line.
export async function writeRows(file, rows) {
  await fs.writeFile(file, `[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]\n`);
}
