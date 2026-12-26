// The star at the top right of a camera: a click or the S key saves the camera on the screen, or takes it out. A filled star is a saved one.
import { nameAlone } from "../places/places.js";
import { onKey } from "../screen/keys.js";

const button = document.getElementById("star");
const label = document.getElementById("star-word");
const message = document.getElementById("star-message");

// getCamera: gives the camera on the screen, or null.
export function createStar(savedList, getCamera) {
  function show() {
    const camera = getCamera();
    const isSaved = camera !== null && savedList.has(camera);
    button.setAttribute("aria-pressed", isSaved);
    label.textContent = isSaved ? "Saved" : "Save";
    message.textContent = "";
  }

  function toggle() {
    const camera = getCamera();
    if (camera !== null) {
      savedList.toggle(camera);
      message.textContent = `${nameAlone(camera)} is ${savedList.has(camera) ? "saved" : "not saved any more"}.`;
    }
  }

  savedList.onChange(show);
  button.addEventListener("click", toggle);
  onKey("s", toggle);
  return { show };
}
