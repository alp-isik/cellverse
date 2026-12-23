// Finds places with free APIs that need no key.
// findCities and findCity: a city name to its place, with the Open-Meteo geocoding API.
// findPlaceName: coordinates to a place name, with the free client-side API of BigDataCloud. Its fair use
// policy allows calls from the visitor's browser for the visitor's own place, not from a server.

import { isObject, isOnEarth } from "../core/checks.js";
import { getPlaceKey } from "../core/place-cache.js";
import { readSavedJson, saveJson } from "../core/storage.js";

// How many places each search asks the API for. The answer is then cut to the count that is needed.
const SEARCH_COUNT = 10;
// The page gives up on an answer after this long: the visitor waits for it.
const ANSWER_MS = 8000;

// Asks Open-Meteo for the cities with this name, the best match first, up to count of them.
// countryCode, like "NO", keeps the matches in one country. A match has a name, a country, a region
// (admin1), a latitude, a longitude, a time zone like "Australia/Sydney", and for most places a
// population. Returns an empty list when there is none.
// The API ranks by its own rules: "Göreme" gives Goreme in Bulgaria first. So the places with the
// typed name in the same letters come first, then those with the same plain letters, each the biggest
// first, and then the rest in the API's order. "Ås" gives Ås in Norway before the bigger Aš in Czechia.
export async function findCities(name, count, countryCode = "") {
  const cities = await askForCities(name, SEARCH_COUNT, countryCode);
  const typedName = toSameLettersName(name);
  const typedPlainName = toSearchName(name);
  const sameLetters = cities.filter((city) => toSameLettersName(city.name) === typedName);
  const samePlainLetters = cities.filter(
    (city) =>
      toSameLettersName(city.name) !== typedName && toSearchName(city.name) === typedPlainName,
  );
  const otherNames = cities.filter((city) => toSearchName(city.name) !== typedPlainName);
  return [
    ...sortBiggestFirst(sameLetters),
    ...sortBiggestFirst(samePlainLetters),
    ...otherNames,
  ].slice(0, count);
}

// Sorts a list in place, and returns it.
function sortBiggestFirst(cities) {
  return cities.sort((first, second) => (second.population ?? 0) - (first.population ?? 0));
}

// A name to compare with another in the same letters, in small letters. normalize("NFC") joins a
// letter and its mark into one, so "Ås" typed as "A" and a ring (like on a Mac) matches "Ås".
function toSameLettersName(name) {
  return name.trim().normalize("NFC").toLowerCase();
}

// A name to compare with another: plain small letters, so "Gøreme", "Göreme" and "goreme" are the same.
function toSearchName(name) {
  return toPlainLetters(name.trim()).toLowerCase();
}

// Letters that do not split into a plain letter and a mark, like the Turkish dotless i.
const PLAIN_LETTERS = {
  ı: "i",
  İ: "I",
  ø: "o",
  Ø: "O",
  æ: "ae",
  Æ: "Ae",
  ß: "ss",
  ł: "l",
  Ł: "L",
  đ: "d",
  Đ: "D",
};

// The name with plain letters: "Göreme" and "Gøreme" become "Goreme".
export function toPlainLetters(name) {
  // normalize("NFD") splits a letter like "ö" into "o" and a mark. \p{M} matches any mark, so the
  // marks are removed.
  let plain = name.normalize("NFD").replace(/\p{M}/gu, "");
  for (const [letter, plainLetter] of Object.entries(PLAIN_LETTERS)) {
    plain = plain.replaceAll(letter, plainLetter);
  }
  return plain;
}

// Asks Open-Meteo once for the cities with this name.
async function askForCities(name, count, countryCode) {
  const params = new URLSearchParams({ name: name, count: count, language: "en", format: "json" });
  if (countryCode !== "") {
    params.set("countryCode", countryCode);
  }
  const response = await fetch(
    "https://geocoding-api.open-meteo.com/v1/search?" + params.toString(),
    { signal: AbortSignal.timeout(ANSWER_MS) },
  );
  if (!response.ok) {
    throw new Error("The geocoding API answered " + response.status);
  }
  const answer = await response.json();
  if (!Array.isArray(answer.results)) {
    return [];
  }
  return answer.results.filter(isUsableCity);
}

// True for a match the page can show: a name, a place on the Earth, and a country code that is text.
// A broken answer can lack them, and the drawing would then stop on every frame.
function isUsableCity(city) {
  if (
    isObject(city) &&
    typeof city.name === "string" &&
    isOnEarth(city.latitude, city.longitude) &&
    (city.country_code === undefined || typeof city.country_code === "string")
  ) {
    return true;
  }
  return false;
}

// The best match for a city name, or null when there is none.
export async function findCity(name, countryCode = "") {
  const cities = await findCities(name, 1, countryCode);
  if (cities.length === 0) {
    return null;
  }
  return cities[0];
}

// The answers of BigDataCloud are saved in the browser (localStorage), one per rounded place. Its fair use
// policy allows a call only for the location the browser has just given, not for a saved one, and blocks an address that does
// not keep to it. The location is saved in place.js, so on the next visit the name comes from here (readPlaceName), and
// BigDataCloud is not asked again.
const SAVED_PLACE_NAMES_KEY = "pixel-window place names";

// Returns the saved answers by place, like { "59.91,10.75": { name, countryName, countryCode } }.
function readSavedPlaceNames() {
  return readSavedJson(SAVED_PLACE_NAMES_KEY, isObject) ?? {};
}

// True for a saved answer the page can use: null (a place with no name), or an object with a name in
// text. A broken one, from an old version or a hand edit, is asked for again.
function isSavedPlaceName(placeName) {
  if (placeName === null) {
    return true;
  }
  if (isObject(placeName) && typeof placeName.name === "string" && placeName.name !== "") {
    return true;
  }
  return false;
}

function savePlaceName(placeKey, placeName) {
  const savedNames = readSavedPlaceNames();
  savedNames[placeKey] = placeName;
  saveJson(SAVED_PLACE_NAMES_KEY, savedNames);
}

// The saved name of the place at these coordinates, as findPlaceName gives it, or undefined when it is not saved.
export function readPlaceName(latitude, longitude) {
  const placeKey = getPlaceKey(latitude, longitude);
  const savedNames = readSavedPlaceNames();
  if (Object.hasOwn(savedNames, placeKey) && isSavedPlaceName(savedNames[placeKey])) {
    return savedNames[placeKey];
  }
  return undefined;
}

// Asks BigDataCloud for the name of the place at these coordinates, once per place. Only for the location that the browser has
// just given (see above). Returns { name, countryName, countryCode }, or null when the place has no name (for example out at sea).
// The coordinates are rounded to about 1 km, like for the weather, so the exact place is not sent.
export async function findPlaceName(latitude, longitude) {
  const savedName = readPlaceName(latitude, longitude);
  if (savedName !== undefined) {
    return savedName;
  }

  const params = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    localityLanguage: "en",
  });
  const response = await fetch(
    "https://api.bigdatacloud.net/data/reverse-geocode-client?" + params.toString(),
    { signal: AbortSignal.timeout(ANSWER_MS) },
  );
  if (!response.ok) {
    throw new Error("The reverse geocoding API answered " + response.status);
  }
  const answer = await response.json();
  // Out of town, city is empty, and locality holds the name of the village or the area.
  let name = answer.city;
  if (name === undefined || name === "") {
    name = answer.locality;
  }
  let placeName = null;
  if (typeof name === "string" && name !== "") {
    placeName = { name: name, countryName: answer.countryName, countryCode: answer.countryCode };
  }
  savePlaceName(getPlaceKey(latitude, longitude), placeName);
  return placeName;
}

// The name of a city for the widget under the clock, like "Sydney, Australia".
export function getCityLabel(city) {
  if (typeof city.country !== "string" || city.country === "") {
    return city.name;
  }
  return city.name + ", " + city.country;
}

// The name of a city in the search list, with its region, so cities with the same name can be told
// apart: "Paris, Île-de-France, France" and "Paris, Texas, United States". A region with the same name
// as the city is left out, like "Oslo, Norway".
export function getCityChoiceLabel(city) {
  const parts = [city.name];
  if (city.admin1 !== undefined && city.admin1 !== city.name) {
    parts.push(city.admin1);
  }
  if (city.country !== undefined) {
    parts.push(city.country);
  }
  return parts.join(", ");
}

// The coordinates as a name, like "59.91° N, 10.75° E", for a place with no known name.
export function getCoordinatesLabel(latitude, longitude) {
  let northOrSouth = "N";
  if (latitude < 0) {
    northOrSouth = "S";
  }
  let eastOrWest = "E";
  if (longitude < 0) {
    eastOrWest = "W";
  }
  return `${Math.abs(latitude).toFixed(2)}° ${northOrSouth}, ${Math.abs(longitude).toFixed(2)}° ${eastOrWest}`;
}
