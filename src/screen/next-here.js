// The arrow to the next camera on the same spot, round and round. It shows only where more than one stands.
import { findCamerasHere, getNextHere } from "../cameras/cameras-here.js";
import { getFullPicture } from "../data/camera-pictures.js";

// getLists: gives { cameras, dots } of each list that shows. getCamera: the one on the screen, or null. goTo: goes to another one.
export function createNextHere(button, { getLists, getCamera, goTo }) {
  let next = null;

  // For a new camera on the screen, and when other lists show.
  function show() {
    const camera = getCamera();
    const here = camera === null ? [] : findCamerasHere(getLists(), camera);
    next = here.length > 1 ? getNextHere(here, camera) : null;
    button.hidden = next === null;
  }

  function loadNext() {
    if (next !== null) {
      getFullPicture(next).catch(() => {});
    }
  }

  button.addEventListener("pointerenter", loadNext);
  button.addEventListener("focus", loadNext);
  button.addEventListener("click", () => {
    if (next !== null) {
      goTo(next);
    }
  });
  return { show };
}
