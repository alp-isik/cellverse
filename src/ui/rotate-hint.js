// The rotate hint: on a screen held upright, the wide scene shows only its middle, so a small note
// asks to rotate the screen. CSS shows it only on an upright screen. The close button hides it,
// and the browser remembers that, so it stays closed after a reload.

const rotateHint = document.getElementById("rotate-hint");
const rotateHintCloseButton = document.getElementById("rotate-hint-close");
const placeButton = document.getElementById("place");

// The key for "the hint was closed" in the browser's storage (localStorage).
const ROTATE_HINT_CLOSED_KEY = "digital-clock-rotate-hint-closed";

function isRotateHintClosed() {
  try {
    if (localStorage.getItem(ROTATE_HINT_CLOSED_KEY) === "yes") {
      return true;
    }
    return false;
  } catch (error) {
    // The storage can be blocked, for example in a private window. Then the hint shows again.
    return false;
  }
}

function closeRotateHint() {
  // The close button had the focus. It goes to the place name, the next part, not to the page top.
  placeButton.focus();
  rotateHint.classList.add("closed");
  try {
    localStorage.setItem(ROTATE_HINT_CLOSED_KEY, "yes");
  } catch (error) {
    // Not saved. The hint stays closed until the page loads again.
  }
}

if (isRotateHintClosed()) {
  rotateHint.classList.add("closed");
}
rotateHintCloseButton.addEventListener("click", closeRotateHint);
