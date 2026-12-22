// The place the page shows: the default city at the start (see start-city.js), then the visitor's own place when the browser gives it,
// with its name and its city from the geocoding API. The browser asks the visitor for the location only
// after a click on the house next to the place name (see ui/home-button.js), never at load.

import { findCity, findPlaceName, getCityLabel, getCoordinatesLabel } from "./geocoding.js";
import { isObject, isOnEarth } from "../core/checks.js";
import { readSavedJson, saveJson } from "../core/storage.js";
import { setShownTimeZone } from "../core/time.js";
import { getStartCity } from "./start-city.js";
import { refreshWeather } from "../world/weather/weather.js";

// The city of a first visit.
const START_CITY = getStartCity(Intl.DateTimeFormat().resolvedOptions().timeZone);

// The place the page shows. If the browser shares the real location, it replaces the start city.
// name is shown in the widget under the clock. city is the geocoding answer for the place, or null
// while it is not known. isSearchedCity is true while the page shows a city from the search
// (see city-search.js).
export const place = {
  latitude: START_CITY.latitude,
  longitude: START_CITY.longitude,
  name: getCityLabel(START_CITY),
  city: START_CITY,
  isSearchedCity: false,
};

// A place with at least this many people counts as a big city.
const BIG_CITY_POPULATION = 100000;

// city is an answer of findCity (see geocoding.js), or null for a place that is not known. The answer has no population for some
// places. Then the place counts as small.
export function isBigCity(city) {
  if (city === null || city.population === undefined) {
    return false;
  }
  if (city.population >= BIG_CITY_POPULATION) {
    return true;
  }
  return false;
}

// The time zone of the page's own place: the one of the start city on a first visit, and null for the visitor's place, because that
// has the time zone of the computer.
export function getOwnTimeZone() {
  return place.city === START_CITY ? START_CITY.timezone : null;
}

// The answer to the location question is saved in the browser (localStorage), so the page shows the
// place at once on the next visit, and does not ask again after a no.
const SAVED_PLACE_KEY = "digitalClockPlace";

// True for a saved answer: { latitude, longitude } or "declined".
function isSavedPlace(saved) {
  if (saved === "declined" || (isObject(saved) && isOnEarth(saved.latitude, saved.longitude))) {
    return true;
  }
  return false;
}

function savePlace(answer) {
  saveJson(SAVED_PLACE_KEY, answer);
}

// True when the browser keeps the visitor's own place. A "no" to the location question is no place.
export function hasSavedPlace() {
  const savedPlace = readSavedJson(SAVED_PLACE_KEY, isSavedPlace);
  if (savedPlace === null || savedPlace === "declined") {
    return false;
  }
  return true;
}

// True when the browser can still ask the visitor for the location: it has the question, and nothing
// is saved, no place and no "no". Only then a click on the house on the start place asks (see
// ui/home-button.js).
export function canAskForLocation() {
  if (!navigator.geolocation) {
    return false;
  }
  if (readSavedJson(SAVED_PLACE_KEY, isSavedPlace) !== null) {
    return false;
  }
  return true;
}

// True while the name of the visitor's own place is not known because the lookup failed, for example
// without the network. Then each weather refresh asks again (findMissingPlaceName, see weather.js).
let isPlaceNameMissing = false;

// Finds the name and the population of the visitor's own place, the same way as for a searched city:
// the name from the coordinates, then the city by that name (see place/geocoding.js).
// Until then, and without the network, the coordinates are the name.
export async function findRealPlaceName() {
  place.name = getCoordinatesLabel(place.latitude, place.longitude);
  place.city = null;
  await lookUpRealPlaceName();
}

// Asks again for the name of the own place, when the last lookup failed and the own place still shows.
// BigDataCloud is asked only until it answers once: findPlaceName saves the answer (see geocoding.js).
export function findMissingPlaceName() {
  if (!isPlaceNameMissing || place.isSearchedCity) {
    return;
  }
  lookUpRealPlaceName();
}

// The lookup for findRealPlaceName. If it fails, isPlaceNameMissing marks it for the next try. The page
// can move on while the answer is on its way: to a city from the search, or to another own place, on a
// laptop that moved. Then the answer is for the old place, and it is left out.
async function lookUpRealPlaceName() {
  const latitude = place.latitude;
  const longitude = place.longitude;
  const isPlaceLeft = () =>
    place.isSearchedCity || place.latitude !== latitude || place.longitude !== longitude;
  isPlaceNameMissing = false;
  try {
    const placeName = await findPlaceName(latitude, longitude);
    if (placeName === null || isPlaceLeft()) {
      return;
    }
    place.name = getCityLabel({ name: placeName.name, country: placeName.countryName });
    const city = await findCity(placeName.name, placeName.countryCode);
    if (city === null || isPlaceLeft()) {
      return;
    }
    place.name = getCityLabel(city);
    place.city = city;
  } catch {
    // No network: the place keeps the name it has, and the next weather refresh asks again.
    isPlaceNameMissing = !isPlaceLeft();
  }
}

// Moves the page to the visitor's own place and finds its name.
function showRealPlace(latitude, longitude) {
  place.latitude = latitude;
  place.longitude = longitude;
  findRealPlaceName();
  setShownTimeZone(getOwnTimeZone());
}

// The location the browser gave while a searched city showed, or null. The house button goes there.
let locationFoundDuringSearch = null;

// For the house button, after it put back the own place (see city-search.js). If the browser gave the
// real location while the searched city showed, the page moves there now. Returns true when it did.
export function showLocationFoundDuringSearch() {
  if (locationFoundDuringSearch === null) {
    return false;
  }
  showRealPlace(locationFoundDuringSearch.latitude, locationFoundDuringSearch.longitude);
  locationFoundDuringSearch = null;
  return true;
}

// Runs at load: shows the saved place, if there is one. The browser does not ask the visitor here: the
// visitor asks with the house next to the place name (askBrowserForLocation). Until then, and
// after a no, the clock keeps the start city.
export function askForRealLocation() {
  setShownTimeZone(getOwnTimeZone());
  const savedPlace = readSavedJson(SAVED_PLACE_KEY, isSavedPlace);
  if (savedPlace === "declined") {
    return;
  }
  if (savedPlace !== null) {
    showRealPlace(savedPlace.latitude, savedPlace.longitude);
  }
  askAgainIfAllowed();
}

// When the permission is given already, the browser answers with no question to the visitor. So a
// laptop that moved gets its new place, and a visitor who allowed it before gets it back.
async function askAgainIfAllowed() {
  if (!navigator.permissions) {
    return;
  }
  let permission;
  try {
    permission = await navigator.permissions.query({ name: "geolocation" });
  } catch {
    // Older Safari does not know the name "geolocation": keep the saved place.
    return;
  }
  if (permission.state === "granted") {
    askBrowserForLocation();
  }
}

// Asks the browser for the visitor's location. If the permission is not given yet, the browser asks the
// visitor. onFound runs when the page has moved to the visitor's place.
export function askBrowserForLocation(onFound = () => {}) {
  if (!navigator.geolocation) {
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      // Rounded to 3 decimals, about 100 m: no part of the page needs more (see the privacy part of
      // the README), so the browser does not keep where the visitor lives.
      const latitude = Number(position.coords.latitude.toFixed(3));
      const longitude = Number(position.coords.longitude.toFixed(3));
      if (latitude === place.latitude && longitude === place.longitude) {
        onFound();
        return;
      }
      savePlace({ latitude: latitude, longitude: longitude });
      // A city from the search stays. The house button goes to the real place.
      if (place.isSearchedCity) {
        locationFoundDuringSearch = { latitude: latitude, longitude: longitude };
        return;
      }
      showRealPlace(latitude, longitude);
      // The weather was for the start city until now, so ask for the weather of the real place.
      refreshWeather();
      onFound();
    },
    (error) => {
      // Save only a real no. If the location just failed, the page tries again next time.
      if (error.code === error.PERMISSION_DENIED) {
        savePlace("declined");
      }
    },
  );
}
