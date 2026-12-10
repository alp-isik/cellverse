// The rotate hint: on a screen held upright, the wide scene shows only its middle, so a small note
// asks to rotate the screen. CSS shows it only on an upright screen. The close button hides it,
// and the browser remembers that, so it stays closed after a reload.

import { readSavedFlag, saveFlag } from "../core/storage.js";

const rotateHint = document.getElementById("rotate-hint");
const rotateHintCloseButton = document.getElementById("rotate-hint-close");
const placeButton = document.getElementById("place");

// The key for "the hint was closed" in the browser's storage (localStorage).
const ROTATE_HINT_CLOSED_KEY = "digital-clock-rotate-hint-closed";

function closeRotateHint() {
  // The close button had the focus. It goes to the place name, the next part, not to the page top.
  placeButton.focus();
  rotateHint.classList.add("closed");
  saveFlag(ROTATE_HINT_CLOSED_KEY, true);
}

if (readSavedFlag(ROTATE_HINT_CLOSED_KEY)) {
  rotateHint.classList.add("closed");
}
rotateHintCloseButton.addEventListener("click", closeRotateHint);
