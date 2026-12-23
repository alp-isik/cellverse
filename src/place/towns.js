// The towns of the world that a press on the globe can find: about 7300, with their country and time zone.
// tools/globe/build-towns.py builds the list once, so the page asks no service. The page reads it when the globe shows
// and has all its maps, or at the first press.

import { START_CITIES } from "./start-city.js";
import { BIG_CITIES } from "../world/globe/big-cities.js";

// The page gives up on the list after this long: the visitor waits for it.
const ANSWER_MS = 8000;
// A town wins over a nearer one that is much smaller: 10 times the people count as much as these pixels.
const PIXELS_PER_TENFOLD = 1.5;

const KNOWN_CITIES = [...START_CITIES, ...BIG_CITIES];

// The request for the list, and the list once it is there.
let towns = null;
let loadedTowns = null;

// The fields of an answer of the city search (see geocoding.js), and the people with the suburbs, for findMeantTown: a press
// between twin cities means the main one. The zone of a few towns near a border is the one of a neighbour, so the answer
// with the weather has the last word (hasGuessedZone, see world/weather/weather.js).
function toCity(content, [name, code, latitude, longitude, zone, people, withSuburbs]) {
  return {
    name,
    country: content.countries[code],
    country_code: code,
    latitude,
    longitude,
    timezone: content.zones[zone],
    population: people,
    peopleWithSuburbs: withSuburbs,
    hasGuessedZone: true,
  };
}

async function readTowns() {
  const response = await fetch("globe/towns.json", { signal: AbortSignal.timeout(ANSWER_MS) });
  if (!response.ok) {
    throw new Error("The list of towns gave " + response.status);
  }
  const content = await response.json();
  return content.towns.map((row) => toCity(content, row));
}

// The towns, the biggest first, or null when they do not come. The next press asks again.
export async function loadTowns() {
  towns ??= readTowns();
  try {
    loadedTowns = await towns;
    return loadedTowns;
  } catch (error) {
    console.warn("The towns could not be read:", error);
    towns = null;
    return null;
  }
}

// The towns, or null while they are not there. It does not ask for them.
export function getLoadedTowns() {
  return loadedTowns;
}

// The town that a press means, or null. getDistance: how far a town is from the press, in pixels. reach: the most of them.
// scoreToBeat: something else is there too, with this score (see ui/globe-target.js). The lowest score wins.
export function findMeantTown(allTowns, getDistance, reach, scoreToBeat = Infinity) {
  let best = null;
  let bestScore = scoreToBeat;
  for (const town of allTowns) {
    const distance = getDistance(town);
    const score = distance - PIXELS_PER_TENFOLD * Math.log10(town.peopleWithSuburbs + 1);
    if (distance <= reach && score < bestScore) {
      best = town;
      bestScore = score;
    }
  }
  return best;
}

export function findNearestTown(allTowns, getDistance) {
  return allTowns.reduce((best, town) => (getDistance(town) < getDistance(best) ? town : best));
}

// The same city as the globe and the menu know it, or the town itself.
export function getKnownCity(town) {
  return (
    KNOWN_CITIES.find(
      ({ name, country_code }) => name === town.name && country_code === town.country_code,
    ) ?? town
  );
}
