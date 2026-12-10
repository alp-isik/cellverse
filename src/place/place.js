// The place the page shows: Oslo at the start, then the visitor's own place when the browser gives it,
// with its name and its city from the geocoding API.

import { findCity, findPlaceName, getCityLabel, getCoordinatesLabel } from "./geocoding.js";
import { isObject, isOnEarth } from "../core/checks.js";
import { readSavedJson, saveJson } from "../core/storage.js";
import { refreshWeather } from "../background/weather/weather.js";
import { showSkylineForCity } from "../background/places/skyline.js";

// The start place, Oslo, as the geocoding API gives it (see place/geocoding.js), so the page knows its
// population, country and region without the network. "PPLC" marks a capital.
const START_CITY = {
  name: "Oslo",
  country: "Norway",
  country_code: "NO",
  admin1: "Oslo",
  feature_code: "PPLC",
  latitude: 59.91,
  longitude: 10.75,
  population: 1082575,
};

// The place the page shows. If the browser shares the real location, it replaces Oslo.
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

// True while the name of the visitor's own place is not known because the lookup failed, for example
// without the network. Then each weather refresh asks again (findMissingPlaceName, see weather.js).
let isPlaceNameMissing = false;

// Finds the name and the population of the visitor's own place, the same way as for a searched city:
// the name from the coordinates, then the city by that name (see place/geocoding.js).
// Until then, and without the network, the coordinates are the name.
export async function findRealPlaceName() {
  place.name = getCoordinatesLabel(place.latitude, place.longitude);
  place.city = null;
  showSkylineForCity(null);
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

// The lookup for findRealPlaceName. If it fails, isPlaceNameMissing marks it for the next try.
async function lookUpRealPlaceName() {
  const latitude = place.latitude;
  const longitude = place.longitude;
  isPlaceNameMissing = false;
  try {
    const placeName = await findPlaceName(latitude, longitude);
    // A city from the search keeps its name. The house button asks again (see city-search.js).
    if (placeName === null || place.isSearchedCity) {
      return;
    }
    place.name = getCityLabel({ name: placeName.name, country: placeName.countryName });
    const city = await findCity(placeName.name, placeName.countryCode);
    if (city === null || place.isSearchedCity) {
      return;
    }
    place.name = getCityLabel(city);
    place.city = city;
    showSkylineForCity(city);
  } catch {
    // No network: the place keeps the name it has, and the next weather refresh asks again.
    isPlaceNameMissing = true;
  }
}

// Moves the page to the visitor's own place and finds its name.
function showRealPlace(latitude, longitude) {
  place.latitude = latitude;
  place.longitude = longitude;
  findRealPlaceName();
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

// Uses the saved answer if there is one. Otherwise the browser asks the user, one time.
// If the user says no, the clock keeps Oslo.
export function askForRealLocation() {
  showSkylineForCity(place.city);
  const savedPlace = readSavedJson(SAVED_PLACE_KEY, isSavedPlace);
  if (savedPlace === "declined") {
    return;
  }
  if (savedPlace !== null) {
    showRealPlace(savedPlace.latitude, savedPlace.longitude);
    askAgainIfAllowed();
    return;
  }
  askBrowserForLocation();
}

// The saved place shows at once. A laptop that moved gets its new place too: when the permission is
// given already, the browser answers again with no question to the visitor.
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

function askBrowserForLocation() {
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
        return;
      }
      savePlace({ latitude: latitude, longitude: longitude });
      // A city from the search stays. The house button goes to the real place.
      if (place.isSearchedCity) {
        locationFoundDuringSearch = { latitude: latitude, longitude: longitude };
        return;
      }
      showRealPlace(latitude, longitude);
      // The weather was for Oslo until now, so ask for the weather of the real place.
      refreshWeather();
    },
    (error) => {
      // Save only a real no. If the location just failed, the page tries again next time.
      if (error.code === error.PERMISSION_DENIED) {
        savePlace("declined");
      }
    },
  );
}
