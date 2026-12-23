// "Share Paris" at the foot of the menu: a link to the place that shows (see place/share-link.js). A phone opens its own list of
// apps to share with, and a computer copies the link. At the own place it is only the link to the page.

import { isTouchDevice } from "../../core/device.js";
import { place } from "../../place/place.js";
import { getShareLink } from "../../place/share-link.js";

const button = document.getElementById("menu-share");
const text = button.querySelector("span");
const ANSWER_MS = 3000;

let answerTimer = null;

function getButtonText() {
  if (!place.isSearchedCity) {
    return "Share";
  }
  // Coordinates have a comma too.
  return /^\d/.test(place.name) ? "Share this place" : `Share ${place.name.split(",")[0]}`;
}

function setText(value) {
  if (text.textContent !== value) {
    text.textContent = value;
  }
}

function showAnswer(answer) {
  clearTimeout(answerTimer);
  answerTimer = setTimeout(() => {
    answerTimer = null;
    showShareButton();
  }, ANSWER_MS);
  setText(answer);
}

async function share() {
  const link = getShareLink(place, window.location);
  if (isTouchDevice() && navigator.share !== undefined) {
    const title = place.isSearchedCity ? `${place.name} - ${document.title}` : document.title;
    // The visitor can close the list of apps, and that is no error.
    navigator.share({ title, url: link }).catch(() => {});
    return;
  }
  try {
    await navigator.clipboard.writeText(link);
    showAnswer("Link copied");
  } catch {
    showAnswer("The browser did not copy it");
  }
}

// Runs 5 times a second while the menu is open (see menu.js).
export function showShareButton() {
  if (answerTimer === null) {
    setText(getButtonText());
  }
}

export function startShareButton() {
  button.addEventListener("click", share);
}
