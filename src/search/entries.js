// What the search can find: the countries, the places and the cameras. An entry is:
//   name, detail: the two texts of its line. camera, or place with spot: where it goes, and the line under its name.
//   key, secondKeys, moreKey, weight: for match.js.
import { isFilm } from "../films/films.js";
import { nameAlone } from "../places/places.js";
import { getCountryName, getOtherNames, nameInText } from "./countries.js";
import { fold } from "./match.js";

// A country stands above its cities, and a camera under a town of its name.
const COUNTRY_WEIGHT = 4.5;
const CAMERA_WEIGHT = 0.4;

// 1 more for each ten times as many people.
const weighPeople = (thousands) => Math.log10(thousands + 1);

// { name, key } of each country, worked out one time for all its places.
const countries = new Map();

function getCountry(country) {
  if (!countries.has(country)) {
    const name = getCountryName(country);
    countries.set(country, { name, key: fold(`${name} ${getOtherNames(country)}`) });
  }
  return countries.get(country);
}

export function toPlaceEntry(place) {
  const { name, key } = getCountry(place.country);
  const { state, secondNames } = place;
  // "Texas, United States" tells one Paris from the other.
  const region = state === undefined ? name : `${state}, ${name}`;
  return {
    name: place.name,
    detail: region,
    place,
    spot: region,
    key: fold(place.name),
    secondKeys: secondNames?.map(fold),
    moreKey: state === undefined ? key : `${fold(state)} ${key}`,
    weight: weighPeople(place.thousands),
  };
}

// The same entry, with the second names and the state of its place when these came after it.
export function renewEntry(entry) {
  const { place, isCountry } = entry;
  const hasMore = place?.secondNames !== undefined || place?.state !== undefined;
  return hasMore && !isCountry ? toPlaceEntry(place) : entry;
}

export function toCameraEntry(camera) {
  const kind = isFilm(camera) ? "Live video" : "Camera";
  return {
    name: nameAlone(camera),
    detail: `${kind}: ${camera.spot}`,
    camera,
    key: fold(camera.name),
    moreKey: fold(`${camera.spot} ${kind}`),
    weight: CAMERA_WEIGHT,
  };
}

// A country has the clock and the weather of its capital. Without a capital, its biggest place stands for it.
// places: the most important first.
export function toCountryEntries(places) {
  const main = new Map();
  for (const place of places) {
    if (!main.has(place.country) || (place.isCapital && !main.get(place.country).isCapital)) {
      main.set(place.country, place);
    }
  }
  return [...main].map(([country, place]) => {
    const name = getCountryName(country);
    return {
      name,
      detail: "Country",
      place: { ...place, name: nameInText(country) },
      spot: place.name,
      isCountry: true,
      key: fold(name),
      moreKey: fold(getOtherNames(country)),
      weight: COUNTRY_WEIGHT,
    };
  });
}
