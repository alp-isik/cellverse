// "My location": the round button in the corner, and the line at the end of the city search. It goes to the visitor's own place,
// from a searched city, from another part of the globe and from the globe down into the scene. It is lit while this page shows
// the place that the browser gave, also when another tab got it. While the page does not know that place, a click asks the
// browser for it, also after an earlier no: the visitor can have changed the setting. When no place comes, a line says why,
// with a button that opens the city search.

import { askBrowserForLocation, isOwnPlaceShown, place } from "../place/place.js";
import { zoomGlobeTo } from "../world/globe/globe.js";
import { openSearch, showHome } from "./city-search.js";
import { closeMenu } from "./menu/menu.js";

const cornerButton = document.getElementById("home-button");
const searchButton = document.getElementById("place-home");
const searchButtonText = document.getElementById("place-home-text");
const message = document.getElementById("home-message");
const MESSAGE_SECONDS = 15;

let messageTimer = null;

// At home it is the current location (aria-current), not a button that is on or off (aria-pressed): a click does not
// turn it off.
function showHomeButtons() {
  const isHome = isOwnPlaceShown();
  const name = isHome ? "You are here" : "Go to my location";
  if (searchButtonText.textContent !== name) {
    searchButtonText.textContent = name;
    cornerButton.setAttribute("aria-label", name);
  }
  for (const button of [cornerButton, searchButton]) {
    if (isHome) {
      button.setAttribute("aria-current", "location");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}

function clearMessage() {
  clearTimeout(messageTimer);
  message.replaceChildren();
}

function makeSearchButton() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "main-button";
  button.textContent = "Or search for your city";
  button.addEventListener("click", (event) => {
    // The page closes the search after a click beside it (see city-search.js).
    event.stopPropagation();
    closeMenu();
    openSearch();
    clearMessage();
  });
  return button;
}

function showMessage(text) {
  clearMessage();
  message.append(text, " ", makeSearchButton());
  const clearLater = () => {
    // Not while the keyboard is on the button: its focus would be lost.
    if (message.contains(document.activeElement)) {
      messageTimer = setTimeout(clearLater, 1000);
    } else {
      clearMessage();
    }
  };
  messageTimer = setTimeout(clearLater, MESSAGE_SECONDS * 1000);
}

// Escape closes it, like the menu and the search. The focus goes back to the button that asked.
function closeMessage(event) {
  if (event.key !== "Escape" || message.textContent === "") {
    return;
  }
  if (message.contains(document.activeElement)) {
    cornerButton.focus({ preventScroll: true });
  }
  clearMessage();
}

// In the scene, the page shows the place at once.
function zoomIntoOwnPlace() {
  zoomGlobeTo(place.latitude, place.longitude);
}

function goHome() {
  clearMessage();
  showHome();
  showHomeButtons();
  if (isOwnPlaceShown()) {
    zoomIntoOwnPlace();
    return;
  }
  cornerButton.classList.add("is-asking");
  const stopAsking = () => {
    cornerButton.classList.remove("is-asking");
    showHomeButtons();
  };
  askBrowserForLocation(
    (isHere) => {
      stopAsking();
      if (isHere) {
        zoomIntoOwnPlace();
      }
    },
    (isDenied) => {
      stopAsking();
      showMessage(
        isDenied
          ? "Your browser does not share your location. Allow it in the settings of this site."
          : "Your location did not come. Try again in a moment.",
      );
    },
  );
}

cornerButton.addEventListener("click", goHome);
searchButton.addEventListener("click", goHome);
document.addEventListener("keydown", closeMessage);
showHomeButtons();
// The answer of the browser and a searched city come later, so check a few times per second, like
// the place name.
setInterval(showHomeButtons, 250);
