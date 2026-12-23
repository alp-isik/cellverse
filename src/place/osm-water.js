// The water near the exact place, from OpenStreetMap: how far the sea, a lake and a big river really
// are from the point, in km. The land facts of land.js come from a grid of cells of about 5 km, so a
// lake in one corner of a cell counts for the whole cell. This asks the Overpass API of OpenStreetMap
// (free, no login; the data is © OpenStreetMap contributors, ODbL, credited under About in the menu) once per
// place, and saves the answer in the browser. Until it comes, and without the network, land.js keeps
// the grid's sea and counts no lake or river (see addOsmWater).

import { toRadians, wrap } from "../core/math.js";
import { getPlaceAnswer, getPlaceKey } from "../core/place-cache.js";
import { readSavedJson, saveJson } from "../core/storage.js";

// The free public Overpass servers: the main one first, then a mirror. They ask for fair use: one
// request per place, and a longer wait after each round in which every server failed. When they are
// busy, an answer can take half a minute, or not come.
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
// The page gives up on an answer after this many seconds.
const ANSWER_SECONDS = 40;
// How far around the point to look, in km, as boxes. The sea counts up to 5 km, or 10 km for a big
// city (see getWaterKind in land.js), a lake or a river up to 2 km. Past SEA_SEARCH_KM the grid
// tells the sea (see addOsmWater). A box is cheaper for the server than a circle. The answer
// holds the shapes only inside the sea box, so a big lake like Mjøsa does not send its whole shore.
export const SEA_SEARCH_KM = 6;
const WATER_SEARCH_KM = 3;
// A lake counts when it is at least this big, in km². Smaller ones are ponds.
const SMALLEST_LAKE_KM2 = 0.25;
// The size of a degree of latitude, in km.
const KM_PER_DEGREE = 111.2;

// The version of the saved answers. A new rule gets a new version, so the answers are asked again.
const OSM_WATER_VERSION = 1;
const SAVED_WATER_KEY_START = "pixel-window osm water ";

// The water of each place by its key: { seaKm, lakeKm, riverKm }, "asking" while the request runs,
// or { failedAt, failures } after a round in which every server failed.
const waterByPlace = {};

// The box around the point, km wide to each side, as "south,west,north,east" for Overpass, in a list. At the date line it is two
// boxes, one for each side: the documentation of Overpass does not agree with itself on a box whose west is more than its east.
function getBoxes(latitude, longitude, km) {
  const latitudeDegrees = km / KM_PER_DEGREE;
  const longitudeDegrees = km / (KM_PER_DEGREE * Math.max(0.1, Math.cos(toRadians(latitude))));
  const south = Math.max(-90, latitude - latitudeDegrees);
  const north = Math.min(90, latitude + latitudeDegrees);
  const west = longitude - longitudeDegrees;
  const east = longitude + longitudeDegrees;
  let sides = [[west, east]];
  if (west < -180) {
    sides = [
      [west + 360, 180],
      [-180, east],
    ];
  } else if (east > 180) {
    sides = [
      [west, 180],
      [-180, east - 360],
    ];
  }
  return sides.map((side) =>
    [south, side[0], north, side[1]].map((value) => value.toFixed(5)).join(","),
  );
}

// The Overpass question: the coastline near the point, the water areas near it, and the old
// riverbank areas. The answer has their shapes, cut to the sea box. With two boxes, a shape comes once for each: with no points in
// the one where it is not.
export function makeWaterQuery(latitude, longitude) {
  const seaBoxes = getBoxes(latitude, longitude, SEA_SEARCH_KM);
  const waterBoxes = getBoxes(latitude, longitude, WATER_SEARCH_KM);
  const coasts = seaBoxes.map((box) => `way["natural"="coastline"](${box});`);
  const waters = waterBoxes.flatMap((box) => [
    `nwr["natural"="water"](${box});`,
    `way["waterway"="riverbank"](${box});`,
  ]);
  const outputs = seaBoxes.map((box) => `out geom(${box});`);
  return `[out:json][timeout:25];
(
  ${[...coasts, ...waters].join("\n  ")}
);
${outputs.join("\n")}`;
}

// The kind of water of an element from its tags: "sea" for the coastline, "river" for the area of a
// river, "lake" for a lake or a reservoir, or null for the rest (a pond, a basin, a canal).
export function getWaterKindOfTags(tags) {
  if (tags.natural === "coastline") {
    return "sea";
  }
  if (tags.waterway === "riverbank" || tags.water === "river") {
    return "river";
  }
  if (tags.natural !== "water") {
    return null;
  }
  const lakeWaters = [undefined, "lake", "reservoir", "lagoon", "oxbow"];
  if (lakeWaters.includes(tags.water)) {
    return "lake";
  }
  return null;
}

// The lines of an element: a way has one, a relation one for each member. A point outside the box
// comes as null, and a line is cut there.
function getLines(element) {
  if (element.type === "way" && Array.isArray(element.geometry)) {
    return [element.geometry];
  }
  if (element.type === "relation" && Array.isArray(element.members)) {
    return element.members
      .filter((member) => Array.isArray(member.geometry))
      .map((member) => member.geometry);
  }
  return [];
}

// A point in km from the place, east and north. Close to the place the earth is flat enough for this.
function toKmFromPlace(point, latitude, longitude) {
  return {
    // At the date line, a point on its other side is near too, and not 360 degrees away.
    x:
      (wrap(point.lon - longitude + 180, 360) - 180) *
      KM_PER_DEGREE *
      Math.cos(toRadians(latitude)),
    y: (point.lat - latitude) * KM_PER_DEGREE,
  };
}

// The distance in km from the place (0, 0) to the segment from a to b.
function getDistanceToSegment(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  let share = 0;
  if (lengthSquared > 0) {
    share = Math.min(1, Math.max(0, -(a.x * dx + a.y * dy) / lengthSquared));
  }
  return Math.hypot(a.x + share * dx, a.y + share * dy);
}

// The distance in km from the place to the nearest point of the lines.
function getDistanceToLines(lines, latitude, longitude) {
  let nearest = Infinity;
  lines.forEach((line) => {
    const points = line.map((point) =>
      point === null ? null : toKmFromPlace(point, latitude, longitude),
    );
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      if (a === null) {
        continue;
      }
      // The last point, or a point before a cut, is a segment of length 0.
      let b = points[i + 1];
      if (b === undefined || b === null) {
        b = a;
      }
      nearest = Math.min(nearest, getDistanceToSegment(a, b));
    }
  });
  return nearest;
}

// The area of a closed way in km², or null when part of it is outside the box or it is not closed.
// A relation is a big lake with islands or many parts, so it has no area here and counts as big.
function getAreaKm2(element, latitude, longitude) {
  if (
    element.type !== "way" ||
    !Array.isArray(element.geometry) ||
    element.geometry.includes(null)
  ) {
    return null;
  }
  const points = element.geometry.map((point) => toKmFromPlace(point, latitude, longitude));
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length < 4 || first.x !== last.x || first.y !== last.y) {
    return null;
  }
  // The shoelace rule: half the sum of the cross products of the corners.
  let twiceArea = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    twiceArea += points[i].x * points[i + 1].y - points[i + 1].x * points[i].y;
  }
  return Math.abs(twiceArea) / 2;
}

// The water facts from the Overpass answer: { seaKm, lakeKm, riverKm }, the distance in km from the
// place to the nearest of each, or Infinity when there is none near. Ponds do not count as lakes.
export function makeWaterFacts(elements, latitude, longitude) {
  const facts = { seaKm: Infinity, lakeKm: Infinity, riverKm: Infinity };
  elements.forEach((element) => {
    const kind = getWaterKindOfTags(element.tags || {});
    if (kind === null) {
      return;
    }
    if (kind === "lake") {
      const area = getAreaKm2(element, latitude, longitude);
      if (area !== null && area < SMALLEST_LAKE_KM2) {
        return;
      }
    }
    const distance = getDistanceToLines(getLines(element), latitude, longitude);
    const name = kind + "Km";
    facts[name] = Math.min(facts[name], distance);
  });
  return facts;
}

// JSON has no Infinity, so "none near" is saved as null.
function isSavedKm(value) {
  if (value === null || (Number.isFinite(value) && value >= 0)) {
    return true;
  }
  return false;
}

function isSavedWater(saved) {
  if (
    saved?.version === OSM_WATER_VERSION &&
    isSavedKm(saved.seaKm) &&
    isSavedKm(saved.lakeKm) &&
    isSavedKm(saved.riverKm)
  ) {
    return true;
  }
  return false;
}

function readSavedWater(key) {
  const saved = readSavedJson(SAVED_WATER_KEY_START + key, isSavedWater);
  if (saved === null) {
    return null;
  }
  return {
    seaKm: saved.seaKm === null ? Infinity : saved.seaKm,
    lakeKm: saved.lakeKm === null ? Infinity : saved.lakeKm,
    riverKm: saved.riverKm === null ? Infinity : saved.riverKm,
  };
}

function saveWater(key, facts) {
  const saved = {
    version: OSM_WATER_VERSION,
    seaKm: facts.seaKm,
    lakeKm: facts.lakeKm,
    riverKm: facts.riverKm,
  };
  saveJson(SAVED_WATER_KEY_START + key, saved);
}

// A server failed: asks the next one at once. When the last one failed too, marks the place as
// failed, so isTimeToAskAgain (core/retry-wait.js) waits, longer after each round.
function handleFailure(key, latitude, longitude, failures, serverIndex) {
  if (serverIndex + 1 < OVERPASS_URLS.length) {
    askForWater(key, latitude, longitude, failures, serverIndex + 1);
    return;
  }
  waterByPlace[key] = { failedAt: Date.now(), failures: failures + 1 };
}

// Asks a server for the water of the place. failures is how many rounds of requests for it failed
// before. Each round starts with the first server in OVERPASS_URLS.
async function askForWater(key, latitude, longitude, failures, serverIndex = 0) {
  waterByPlace[key] = "asking";
  const url = OVERPASS_URLS[serverIndex];
  try {
    const response = await fetch(url, {
      method: "POST",
      body: new URLSearchParams({ data: makeWaterQuery(latitude, longitude) }),
      signal: AbortSignal.timeout(ANSWER_SECONDS * 1000),
    });
    if (!response.ok) {
      handleFailure(key, latitude, longitude, failures, serverIndex);
      return;
    }
    const answer = await response.json();
    // A busy server answers 200 with a remark, like "Query timed out", and no or only some shapes.
    // That is not "no water", so it is not saved.
    if (answer.remark !== undefined || !Array.isArray(answer.elements)) {
      handleFailure(key, latitude, longitude, failures, serverIndex);
      return;
    }
    const facts = makeWaterFacts(answer.elements, latitude, longitude);
    saveWater(key, facts);
    waterByPlace[key] = facts;
  } catch {
    // No network, no answer in time, or a broken answer.
    handleFailure(key, latitude, longitude, failures, serverIndex);
  }
}

// Returns { seaKm, lakeKm, riverKm } for the exact place, or null while it is not known. The first call
// for a place starts the request, so the page asks again by itself.
export function getOsmWaterAt(exactLatitude, exactLongitude) {
  // Rounded to about 100 m: the answer is for the real spot, and the exact place is not sent.
  const latitude = Number(exactLatitude.toFixed(3));
  const longitude = Number(exactLongitude.toFixed(3));
  const key = getPlaceKey(latitude, longitude, 3);
  return getPlaceAnswer(
    waterByPlace,
    key,
    () => readSavedWater(key),
    (failures) => askForWater(key, latitude, longitude, failures),
  );
}
