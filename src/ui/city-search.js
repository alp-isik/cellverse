// The city search, like the old weather app: click the weather under the clock, type a city, and the
// clock shows that city: its sun, weather, season and local time. "My place" goes back.
// The city's place and time zone come from the free Open-Meteo geocoding API (no key).
// The city goes into the address (?city=Sydney), so a link opens the clock on that city.

import { getTestValue, setTestValue } from "../core/test-values.js";
import { setShownTimeZone } from "../core/time.js";
import { place } from "../background/sky/sun.js";
import { refreshWeather } from "../background/weather/weather.js";
import { setSkylineShown } from "../background/drawing/skyline.js";

// A place with at least this many people counts as a big city, with a skyline (see skyline.js).
const BIG_CITY_POPULATION = 100000;

const widget = document.getElementById("weather-widget");
const form = document.getElementById("city-search");
const input = document.getElementById("city-input");
const message = document.getElementById("city-message");
const homeButton = document.getElementById("city-home");

// The page's own place, kept while a city shows, so "My place" can go back to it.
let homePlace = null;

function openSearch() {
  form.hidden = false;
  input.focus();
}

function closeSearch() {
  form.hidden = true;
  message.textContent = "";
}

function toggleSearch() {
  if (form.hidden) {
    openSearch();
  } else {
    closeSearch();
  }
}

// Asks the geocoding API for a city by name. Returns the best match, or null when there is none.
// A match has a name, a country, a latitude, a longitude and a time zone, like "Australia/Sydney".
async function findCity(name) {
  const params = new URLSearchParams({ name: name, count: 1, language: "en", format: "json" });
  const response = await fetch("https://geocoding-api.open-meteo.com/v1/search?" + params.toString());
  if (!response.ok) {
    throw new Error("The geocoding API answered " + response.status);
  }
  const answer = await response.json();
  if (answer.results === undefined || answer.results.length === 0) {
    return null;
  }
  return answer.results[0];
}

// Shows a city: its place for the sun and the weather, its name in the widget, and its time zone
// for the clock. The camera slides to the city's season on its own (see camera.js).
function showCity(city) {
  if (homePlace === null) {
    homePlace = { ...place };
  }
  place.latitude = city.latitude;
  place.longitude = city.longitude;
  place.name = city.name;
  if (city.country !== undefined) {
    place.name = city.name + ", " + city.country;
  }
  place.isSearchedCity = true;
  setShownTimeZone(city.timezone);
  // The geocoding answer has no population for some places. Then it counts as small.
  setSkylineShown(city.population !== undefined && city.population >= BIG_CITY_POPULATION, city.name);
  setTestValue("city", city.name);
  homeButton.hidden = false;
  refreshWeather();
}

// Goes back to the page's own place and the computer's own time zone.
function showHome() {
  if (homePlace === null) {
    return;
  }
  Object.assign(place, homePlace);
  homePlace = null;
  setShownTimeZone(null);
  setSkylineShown(false);
  setTestValue("city", null);
  homeButton.hidden = true;
  closeSearch();
  refreshWeather();
}

async function handleSearch(event) {
  // The form would reload the page otherwise.
  event.preventDefault();
  const name = input.value.trim();
  if (name === "") {
    return;
  }
  message.textContent = "Searching...";
  try {
    const city = await findCity(name);
    if (city === null) {
      message.textContent = "City not found.";
      return;
    }
    showCity(city);
    input.value = "";
    closeSearch();
  } catch {
    message.textContent = "Could not search right now.";
  }
}

// Opens the city from ?city= in the address, if there is one. If it is not found, the page stays on
// its own place.
async function showCityFromAddress() {
  const name = getTestValue("city");
  if (name === null || name.trim() === "") {
    return;
  }
  try {
    const city = await findCity(name.trim());
    if (city !== null) {
      showCity(city);
    }
  } catch {
    // No network: the page stays on its own place.
  }
}

showCityFromAddress();
widget.addEventListener("click", toggleSearch);
// A click somewhere else on the page closes the search.
document.addEventListener("click", (event) => {
  if (!form.hidden && !form.contains(event.target) && !widget.contains(event.target)) {
    closeSearch();
  }
});
// The widget works like a button from the keyboard too: Tab to it, then Enter or Space.
widget.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    toggleSearch();
  }
});
form.addEventListener("submit", handleSearch);
homeButton.addEventListener("click", showHome);
input.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSearch();
  }
});
