// The place the page shows: the default city at the start (see start-city.js), then the visitor's own place when the browser gives it,
// with its name and its city from the geocoding API. The browser asks the visitor for the location only
// after a click on "My location" (see ui/home-button.js), never at load.

import {
  findCity,
  findPlaceName,
  getCityLabel,
  getCoordinatesLabel,
  readPlaceName,
} from "./geocoding.js";
import { getDegreesApart } from "../core/math.js";
import { setLateTimeZone, setShownTimeZone } from "../core/time.js";
import { readPlaceAnswer, readSavedPlace, saveDeclined, savePlace } from "./saved-place.js";
import { getStartCity } from "./start-city.js";
import { refreshWeather } from "../world/weather/weather.js";

// The city of a first visit.
const START_CITY = getStartCity(Intl.DateTimeFormat().resolvedOptions().timeZone);

// Degrees with 2 decimals, about 1 km, like in the question for the weather. The search gives 5 and the globe gives 2: rounded,
// a city has the same land and the same scene from every way to it.
export function roundDegrees(degrees) {
  return Math.round(degrees * 100) / 100;
}

// The place the page shows. If the browser shares the real location, it replaces the start city.
// name is shown in the widget under the clock. city is the geocoding answer for the place, or null
// while it is not known. isSearchedCity is true while the page shows a city from the search
// (see city-search.js).
export const place = {
  latitude: roundDegrees(START_CITY.latitude),
  longitude: roundDegrees(START_CITY.longitude),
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

// The city of the visitor's place is found by its name. One that is further away than this, in degrees, is another city with the
// same name, like Portland in Oregon for the one in Maine, and can have another time.
const SAME_CITY_DEGREES = 1;

// The time zone of the page's own place: the one of its city, also when the computer is on a trip. null while the city is not known:
// then the clock shows the time of the computer.
export function getOwnTimeZone() {
  if (place.city === null || getDegreesApart(place.city, place) > SAME_CITY_DEGREES) {
    return null;
  }
  return place.city.timezone;
}

// True when the browser keeps the visitor's own place. A "no" to the location question is no place.
export function hasSavedPlace() {
  return readSavedPlace() !== null;
}

// The visitor's own place that this page knows, or null. A browser that saves nothing has only this one.
let ownPlace = null;

// The saved place comes first: another tab of the browser can have found a newer one.
function getOwnPlace() {
  return readSavedPlace() ?? ownPlace;
}

// True while this page shows the visitor's own place.
export function isOwnPlaceShown() {
  const own = getOwnPlace();
  return (
    own !== null &&
    !place.isSearchedCity &&
    own.latitude === place.latitude &&
    own.longitude === place.longitude
  );
}

// True while the name of the visitor's own place is not known because the lookup failed, for example
// without the network. Then each weather refresh asks again (findMissingPlaceName, see weather.js).
let isPlaceNameMissing = false;

// Finds the name and the population of the visitor's own place, the same way as for a searched city:
// the name from the coordinates, then the city by that name (see place/geocoding.js).
// Until then, and without the network, the coordinates are the name.
// isJustGiven: true when the browser gave the location a moment ago. A saved place has only its saved name: BigDataCloud may not
// be asked for it (see geocoding.js).
export async function findRealPlaceName({ isJustGiven = false } = {}) {
  place.name = getCoordinatesLabel(place.latitude, place.longitude);
  place.city = null;
  await lookUpRealPlaceName({ isJustGiven });
}

// Tries again for the name of the own place, when the last lookup failed and the own place still shows: with the saved name, and
// without one with a new location, if the browser gives that with no question.
export async function findMissingPlaceName() {
  if (!isPlaceNameMissing || place.isSearchedCity) {
    return;
  }
  await lookUpRealPlaceName();
  if (isPlaceNameMissing) {
    await askAgainIfAllowed();
  }
}

// The lookup for findRealPlaceName. If it fails, isPlaceNameMissing marks it for the next try. The page
// can move on while the answer is on its way: to a city from the search, or to another own place, on a
// laptop that moved. Then the answer is for the old place, and it is left out.
async function lookUpRealPlaceName({ isJustGiven = false } = {}) {
  const latitude = place.latitude;
  const longitude = place.longitude;
  const isPlaceLeft = () =>
    place.isSearchedCity || place.latitude !== latitude || place.longitude !== longitude;
  isPlaceNameMissing = false;
  try {
    const placeName = isJustGiven
      ? await findPlaceName(latitude, longitude)
      : readPlaceName(latitude, longitude);
    if (placeName === undefined) {
      isPlaceNameMissing = true;
      return;
    }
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
    setLateTimeZone(getOwnTimeZone());
  } catch {
    // No network: the place keeps the name it has, and the next weather refresh asks again.
    isPlaceNameMissing = !isPlaceLeft();
  }
}

// Moves the page to the visitor's own place and finds its name. isJustGiven: see findRealPlaceName.
function showRealPlace(latitude, longitude, { isJustGiven = false } = {}) {
  ownPlace = { latitude, longitude };
  place.latitude = latitude;
  place.longitude = longitude;
  findRealPlaceName({ isJustGiven });
  setShownTimeZone(getOwnTimeZone());
}

// For the button of my location, when no searched city shows any more (see showHome in city-search.js). The own place can be
// another one than the page shows: the browser gave it while a searched city showed, or in another tab. Then the page moves there
// now. Returns true when it did.
export function moveToOwnPlace() {
  const own = getOwnPlace();
  if (own === null || isOwnPlaceShown()) {
    return false;
  }
  showRealPlace(own.latitude, own.longitude);
  return true;
}

// Runs at load: shows the saved place, if there is one. The browser does not ask the visitor here: the
// visitor asks with the house next to the place name (askBrowserForLocation). Until then, and
// after a no, the clock keeps the start city.
export function askForRealLocation() {
  setShownTimeZone(getOwnTimeZone());
  const savedPlace = readPlaceAnswer();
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

// How long the browser may look for the location after the visitor said yes. A PC with no Wi-Fi can look for ever.
const LOCATION_WAIT_MS = 20000;

// Asks the browser for the visitor's location. If the permission is not given yet, the browser asks the
// visitor. onFound(isHere) runs when the browser gave it. isHere: false while a searched city still shows, else the page has moved
// to the visitor's place. onFail(isDenied) runs when the browser gives none.
export function askBrowserForLocation(onFound = () => {}, onFail = () => {}) {
  if (!navigator.geolocation) {
    onFail(false);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      // Rounded to 3 decimals, about 100 m: no part of the page needs more (see the privacy part of
      // the README), so the browser does not keep where the visitor lives.
      const latitude = Number(position.coords.latitude.toFixed(3));
      const longitude = Number(position.coords.longitude.toFixed(3));
      ownPlace = { latitude, longitude };
      savePlace(ownPlace);
      if (latitude === place.latitude && longitude === place.longitude) {
        if (isPlaceNameMissing) {
          lookUpRealPlaceName({ isJustGiven: true });
        }
        onFound(true);
        return;
      }
      // A city from the search stays. The house button goes to the real place.
      if (place.isSearchedCity) {
        // Its name is saved for the way home, when it is no longer a new location.
        findPlaceName(latitude, longitude).then(findMissingPlaceName, () => {});
        onFound(false);
        return;
      }
      showRealPlace(latitude, longitude, { isJustGiven: true });
      // The weather was for the start city until now, so ask for the weather of the real place.
      refreshWeather();
      onFound(true);
    },
    (error) => {
      // Save only a real no. If the location just failed, the page tries again next time.
      if (error.code === error.PERMISSION_DENIED) {
        saveDeclined();
      }
      onFail(error.code === error.PERMISSION_DENIED);
    },
    { timeout: LOCATION_WAIT_MS },
  );
}
