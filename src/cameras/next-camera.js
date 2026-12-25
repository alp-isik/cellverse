// The next camera of random and the tour, loaded before it is needed. When its picture shows nothing (fog, a black night), another one
// takes its place while the visitor still looks at the one before, so nobody waits for that.
import { getFullPicture, getSmallPicture } from "../data/camera-pictures.js";
import { isEmptyPicture } from "../data/empty-picture.js";

// After so many empty ones in a row the next one shows as it is: no source after source is asked without end.
const MOST_PASSED = 5;

// getCameras(): the cameras of the kind that shows, or null when they are not here yet. getHere(): the camera on the screen, or null.
export function createNextCamera({ getCameras, getHere }) {
  let next = null;
  let passed = 0;
  let isFullWanted = false;

  // A source that does not let the page read its pictures stays in: nobody can judge it.
  async function showsNothing(camera, loading) {
    try {
      const picture = await loading;
      return !camera.isImageOnly && (await isEmptyPicture(picture));
    } catch (error) {
      return error.isDown === true;
    }
  }

  // Gives true when the camera is still the next one, so it can load its full picture.
  async function judge(camera, loading) {
    const isPassed = (await showsNothing(camera, loading)) && passed < MOST_PASSED;
    if (camera !== next) {
      return false;
    }
    if (isPassed) {
      passed += 1;
      choose(getCameras().getAnotherGood(new Date()));
    }
    return !isPassed;
  }

  const loadFull = () => judge(next, getFullPicture(next));

  async function choose(camera) {
    next = camera;
    const isStillNext = await judge(camera, getSmallPicture(camera));
    if (isStillNext && isFullWanted) {
      loadFull();
    }
  }

  function chooseFirst(withFull) {
    passed = 0;
    isFullWanted = withFull;
    choose(getCameras().getNextGood(new Date()));
  }

  // Gives false as long as there are no cameras.
  function prepare() {
    const cameras = getCameras();
    if (cameras === null) {
      return false;
    }
    if (next === null || !cameras.isStillNext(next, getHere(), new Date())) {
      chooseFirst(false);
    }
    return true;
  }

  return {
    prepare,
    // Shows the next camera as it is now, and chooses the one after it. withFull: true for the tour, that goes there in some seconds. The
    // full picture then comes after the look at the small one, so no large empty one is loaded.
    take(show, withFull = false) {
      if (prepare()) {
        show(next);
        chooseFirst(withFull);
      }
    },
    // Someone is about to go there: the full picture comes at once.
    loadFully() {
      isFullWanted = true;
      if (next !== null) {
        loadFull();
      }
    },
    // The kind of cameras has changed.
    forget() {
      next = null;
    },
  };
}
