// The city search: click the place name in the title, and a box opens over it. While you type, it
// lists the cities that match, with their region and country. A click on one shows that city. The
// Up and Down arrows mark a city in the list, and Enter shows the marked one (or the first). The page
// then shows that city's sun, weather, season and local time. "Go to my location" under the list
// goes back to the visitor's own place. A searched city starts at now: a picked hour, season or weather goes. The box is a combobox (the WAI-ARIA pattern): the focus
// stays in the text box, and aria-activedescendant tells a screen reader which city is marked.
// The cities come from the free Open-Meteo geocoding API (no key).
// A link with ?city=Sydney opens the clock on that city, and ?near= says which one of that name (see place/share-link.js). A search does not go into the address, so a
// reload goes back to the visitor's own place.

import { getTestValue, setTestValue } from "../core/test-values.js";
import {
  getCurrentHour,
  getPageTime,
  getShownDate,
  isHourOfNow,
  isTimeMoved,
  setPageTime,
  setShownTimeZone,
  startAtTestHour,
  toShownTime,
} from "../core/time.js";
import { findCities, getCityChoiceLabel, getCityLabel } from "../place/geocoding.js";
import { findLinkPlace } from "../place/share-link.js";
import {
  findRealPlaceName,
  getOwnTimeZone,
  moveToOwnPlace,
  place,
  roundDegrees,
} from "../place/place.js";
import { showNow } from "../world/now.js";
import { refreshWeather } from "../world/weather/weather.js";
import { updatePlaceName } from "./place-name.js";

const MAX_CHOICES = 5;
// The list waits until typing stops this long, so it does not ask the API for every letter.
const TYPING_PAUSE_MS = 300;
// A name needs at least this many letters before the list asks for matches.
const MIN_NAME_LENGTH = 2;
// The longest name the search box takes. The longest place names are about 85 letters.
const MAX_NAME_LENGTH = 100;
// A ?city= link that gets no answer asks once more after this long.
const LINK_RETRY_MS = 3000;
const NOT_FOUND = "No city found. Check the spelling.";
const NO_ANSWER = "Could not search right now. Check the connection and try again.";

// The place name in the title opens the search.
const placeButton = document.getElementById("place");
const form = document.getElementById("city-search");
const input = document.getElementById("city-input");
const choiceList = document.getElementById("city-choices");
const message = document.getElementById("city-message");

// The page's own place, kept while a city shows, so Go to my location can go back to it.
let homePlace = null;
// The cities in the list now, the best match first, and the typed name they are for.
let shownChoices = [];
let shownChoicesName = "";
// The place in shownChoices of the city marked with the arrow keys, or -1 when none is marked.
let markedIndex = -1;
// Counts the requests for the list, so an old answer that comes late does not replace a newer one.
let lastRequestNumber = 0;
let typingTimer = null;
// True once the visitor picked a city or went home, so a slow ?city= link does not replace that choice.
let hasVisitorPicked = false;
// True while the search is open because the city of a ?city= link was not found.
let isOpenForLink = false;
// "mouse", "touch" or "pen" from the last press, or "key". The open search remembers the one that opened it.
let lastInput = "key";
let openedWith = "key";

export function openSearch() {
  openedWith = lastInput;
  form.hidden = false;
  placeButton.setAttribute("aria-expanded", "true");
  input.focus();
}

// The focus goes back to the place name when it was in the search, else a keyboard visitor starts
// again at the top of the page. After a finger it has no ring (see title.css) until a key is pressed: the browser would
// draw it, because the visitor typed.
export function closeSearch() {
  const hadFocus = form.contains(document.activeElement);
  form.hidden = true;
  isOpenForLink = false;
  if (hadFocus) {
    placeButton.classList.toggle("by-finger", openedWith === "touch");
    placeButton.focus();
  }
  placeButton.setAttribute("aria-expanded", "false");
  input.value = "";
  showChoices([], "");
  message.textContent = "";
  // A list that is still on its way must not show up later.
  clearTimeout(typingTimer);
  lastRequestNumber += 1;
}

// The place name counts too: a click on it closes the search by itself.
function isInSearch(element) {
  if (form.contains(element) || placeButton.contains(element)) {
    return true;
  }
  return false;
}

function toggleSearch() {
  if (form.hidden) {
    openSearch();
  } else {
    closeSearch();
  }
}

// Shows a city: its place for the sun and the weather, its name in the widget, and its time zone
// for the clock. The scene of the city's season shows on its own (see camera.js).
function showCity(city) {
  if (homePlace === null) {
    homePlace = { ...place };
  }
  place.latitude = roundDegrees(city.latitude);
  place.longitude = roundDegrees(city.longitude);
  place.name = getCityLabel(city);
  place.city = city;
  place.isSearchedCity = true;
  updatePlaceName();
  setShownTimeZone(city.timezone);
  refreshWeather();
}

// Shows the city of a ?city= link. ?hour= is an hour there. What the visitor did with the time before the answer came goes first:
// a picked date and hour stay as they are on the clock, and now stays now.
function showLinkCity(city) {
  if (!isTimeMoved()) {
    showCity(city);
    startAtTestHour();
    return;
  }
  if (isHourOfNow()) {
    showCity(city);
    return;
  }
  const hour = getCurrentHour(getPageTime());
  const shown = toShownTime(getPageTime());
  showCity(city);
  setPageTime(getShownDate(shown.getFullYear(), shown.getMonth(), shown.getDate(), hour));
}

// Goes back to the page's own place and its time zone, or to the visitor's place when it is another one (see home-button.js).
export function showHome() {
  hasVisitorPicked = true;
  dropLink();
  closeSearch();
  const wasCityShown = homePlace !== null;
  if (wasCityShown) {
    Object.assign(place, homePlace);
    homePlace = null;
    setShownTimeZone(getOwnTimeZone());
  }
  const isMoved = moveToOwnPlace();
  if (!isMoved && !wasCityShown) {
    return;
  }
  // The name was not found yet, for example because a search came first.
  if (!isMoved && place.city === null) {
    findRealPlaceName();
  }
  updatePlaceName();
  refreshWeather();
}

// Shows the picked city and closes the search. A ?city= from a link leaves the address, so a reload
// goes back to the own place, not to the city of the link. A city clicked on the globe comes here too
// (see globe-city-buttons.js).
export function pickCity(city) {
  hasVisitorPicked = true;
  if (isOpenForLink) {
    showLinkCity(city);
  } else {
    showCity(city);
  }
  dropLink();
  closeSearch();
}

// A city out of the list of the search. The city of a link keeps the hour, the season and the weather of the link.
function pickSearchedCity(city) {
  if (!isOpenForLink) {
    showNow();
  }
  pickCity(city);
}

// Fills the list with a button for each city. name is the typed name the cities are for. Each button is
// an option of the listbox, out of the Tab order: the arrow keys move through the list.
function showChoices(cities, name) {
  shownChoices = cities;
  shownChoicesName = name;
  markedIndex = -1;
  choiceList.replaceChildren();
  input.setAttribute("aria-expanded", String(cities.length > 0));
  input.removeAttribute("aria-activedescendant");
  cities.forEach((city, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = `city-choice-${i}`;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", "false");
    button.tabIndex = -1;
    // The label starts with the name. The region and country after it are dim.
    const region = document.createElement("span");
    region.className = "city-region";
    region.textContent = getCityChoiceLabel(city).slice(city.name.length);
    button.append(city.name, region);
    button.addEventListener("click", () => pickSearchedCity(city));
    const item = document.createElement("li");
    item.setAttribute("role", "none");
    item.append(button);
    choiceList.append(item);
  });
}

// Marks the city at index in the list, so Enter picks it. It looks like a city under the mouse.
function markChoice(index) {
  markedIndex = index;
  const buttons = choiceList.querySelectorAll("button");
  buttons.forEach((button, i) => {
    button.classList.toggle("is-marked", i === index);
    button.setAttribute("aria-selected", String(i === index));
  });
  input.setAttribute("aria-activedescendant", buttons[index].id);
}

// Down marks the next city in the list, Up the one before. Past the end, it goes around.
function moveMark(event) {
  const count = shownChoices.length;
  if (count === 0) {
    return;
  }
  // Stops the text cursor from jumping to the start or the end of the box.
  event.preventDefault();
  if (event.key === "ArrowDown") {
    markChoice((markedIndex + 1) % count);
  } else if (markedIndex <= 0) {
    markChoice(count - 1);
  } else {
    markChoice(markedIndex - 1);
  }
}

// Asks for the cities that match the typed name, and shows them in the list.
async function updateChoices() {
  const name = input.value.trim();
  lastRequestNumber += 1;
  const requestNumber = lastRequestNumber;
  if (name.length < MIN_NAME_LENGTH) {
    showChoices([], name);
    message.textContent = "";
    return;
  }
  message.textContent = "Searching...";
  try {
    const cities = await findCities(name, MAX_CHOICES);
    // A newer request was made while this one waited.
    if (requestNumber !== lastRequestNumber) {
      return;
    }
    showChoices(cities, name);
    if (cities.length === 0) {
      message.textContent = NOT_FOUND;
    } else {
      message.textContent = "";
    }
  } catch {
    if (requestNumber === lastRequestNumber) {
      // The list of an older text goes, so no click or arrow picks from it. Enter asks again.
      showChoices([], "");
      message.textContent = NO_ANSWER;
    }
  }
}

// Asks for the list once typing stops for a moment.
function handleTyping() {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(updateChoices, TYPING_PAUSE_MS);
}

// True when the box holds name, and the list shows the cities for it.
function isListFor(name) {
  if (input.value.trim() === name && shownChoicesName === name) {
    return true;
  }
  return false;
}

// Enter shows the city marked with the arrow keys, or else the best match. If the list is not for the
// text in the box now, for example because Enter came right after typing, it asks first.
async function handleSearch(event) {
  // The form would reload the page otherwise.
  event.preventDefault();
  clearTimeout(typingTimer);
  const enteredName = input.value.trim();
  if (enteredName.length < MIN_NAME_LENGTH) {
    message.textContent = `Type at least ${MIN_NAME_LENGTH} letters.`;
    return;
  }
  if (!isListFor(enteredName)) {
    await updateChoices();
  }
  // The text changed while the list was on its way, or the request failed. Then Enter picks nothing,
  // so it only shows a city for the text Enter was pressed for.
  if (!isListFor(enteredName)) {
    return;
  }
  if (markedIndex >= 0) {
    pickSearchedCity(shownChoices[markedIndex]);
  } else if (shownChoices.length > 0) {
    pickSearchedCity(shownChoices[0]);
  }
}

// Takes the link to a place out of the address.
function dropLink() {
  setTestValue("city", null);
  setTestValue("near", null);
}

async function findLinkPlaceTwice(name) {
  const near = getTestValue("near");
  try {
    return await findLinkPlace(name, near);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, LINK_RETRY_MS));
    return findLinkPlace(name, near);
  }
}

// Opens the city from ?city= in the address, if there is one. If it does not come, the page stays on
// its own place, and the search opens with the name and says why. What the visitor did while the answer was on its way goes
// first: a picked city, the way home, or a search that is open.
async function showCityFromAddress() {
  const name = getTestValue("city")?.trim().slice(0, MAX_NAME_LENGTH) ?? "";
  if (name === "") {
    return;
  }
  let reason = NOT_FOUND;
  let city = null;
  try {
    city = await findLinkPlaceTwice(name);
  } catch {
    reason = NO_ANSWER;
  }
  if (hasVisitorPicked || !form.hidden) {
    return;
  }
  if (city !== null) {
    showLinkCity(city);
    return;
  }
  openSearch();
  isOpenForLink = true;
  input.value = name;
  message.textContent = reason;
}

input.maxLength = MAX_NAME_LENGTH;
showCityFromAddress();
document.addEventListener("pointerdown", (event) => (lastInput = event.pointerType), {
  capture: true,
});
document.addEventListener(
  "keydown",
  () => {
    lastInput = "key";
    placeButton.classList.remove("by-finger");
  },
  { capture: true },
);
// The place name is a button, so the keyboard works too: Tab to it, then Enter or Space.
placeButton.addEventListener("click", toggleSearch);
// A click somewhere else on the page closes the search.
document.addEventListener("click", (event) => {
  if (!form.hidden && !isInSearch(event.target)) {
    closeSearch();
  }
});
// Tab out of the search closes it too. Only when the focus goes to another part of the page: a
// browser that does not focus a clicked button gives no new focus, and the click above handles that.
form.addEventListener("focusout", (event) => {
  if (!form.hidden && event.relatedTarget !== null && !isInSearch(event.relatedTarget)) {
    closeSearch();
  }
});
input.addEventListener("input", handleTyping);
form.addEventListener("submit", handleSearch);
// On the form, so Escape works on a city in the list too, not only in the text box.
form.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSearch();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    moveMark(event);
  }
});
