// The two arrows of the walk through the cameras around (../cameras/walk.js): to the next one, and back along the same way. Both keep
// their place as long as a camera shows, and one that leads nowhere is only dimmed, so nothing moves and the keyboard stays on it.
import { createWalk } from "../cameras/walk.js";
import { getFullPicture } from "../data/camera-pictures.js";
import { isFilm } from "../films/films.js";
import { hasYoutubeYes } from "../films/youtube-yes.js";
import { findNearest, toPoints } from "../globe/sphere.js";
import { formatKm, nameAlone } from "../places/places.js";

const HERE_KM = 0.05;

// "right here", "400 m", "2 km", and far away in round numbers.
function formatStep(km) {
  if (km < HERE_KM) {
    return "right here";
  }
  if (km < 0.95) {
    return `${Math.round(km * 10) * 100} m`;
  }
  return km < 100 ? `${Math.round(km)} km` : formatKm(km);
}

// Farther away than this the name of the town says more than the spot.
const TOWN_KM = 10;

// { name: "Bergen", way: "300 km" }, and in the same town the spot: { name: "Bygdøy", way: "2 km" }.
function describeStep(from, to) {
  const { km } = findNearest(toPoints([to]), from);
  const name = to.name === from.name || km < TOWN_KM ? to.spot : nameAlone(to);
  return { name, way: formatStep(km) };
}

const loadPicture = (camera) => getFullPicture(camera).catch(() => {});

// getLists: gives { cameras } of each list that shows. getCamera: the one on the screen, or null. goTo: goes to another one.
// isWaiting: true while a picture is on its way.
export function createWalkButtons({ getLists, getCamera, goTo, isWaiting }) {
  const get = (id) => document.getElementById(id);
  const message = get("walk-message");
  // Who stays with pictures walks on without the live videos, and is not asked again at each step.
  let hasNoFilms = false;
  const walk = createWalk(getLists, (camera) => !hasNoFilms || !isFilm(camera) || hasYoutubeYes());
  let ahead = null;

  function createArrow(button, labels, step) {
    const place = button.querySelector(".tip span");
    const way = button.querySelector(".tip b");
    let camera = null;
    button.addEventListener("pointerenter", () => camera !== null && loadPicture(camera));
    button.addEventListener("focus", () => camera !== null && loadPicture(camera));
    button.addEventListener("click", () => {
      if (camera !== null) {
        walk.ask(camera, step);
        goTo(camera);
      }
    });
    return {
      getCamera: () => camera,
      show(next) {
        camera = next;
        const here = camera === null ? null : describeStep(getCamera(), camera);
        place.textContent = here?.name;
        way.textContent = here?.way;
        button.setAttribute("aria-disabled", camera === null);
        button.setAttribute(
          "aria-label",
          camera === null ? labels.none : `${labels.to} ${here.name}, ${here.way}`,
        );
      },
    };
  }

  const next = createArrow(
    get("walk-next"),
    { to: "Next camera:", none: "No other camera to go to" },
    1,
  );
  const back = createArrow(get("walk-back"), { to: "Back to", none: "The walk starts here" }, -1);

  // When other lists show. On the globe there is no walk, and the keys do nothing.
  function update() {
    const isInCamera = getCamera() !== null;
    next.show(isInCamera ? walk.findNext() : null);
    back.show(isInCamera ? walk.getBefore() : null);
  }

  // For a new camera on the screen, or the globe.
  function show() {
    const camera = getCamera();
    const news = walk.arrive(camera);
    hasNoFilms = hasNoFilms && news !== "new";
    update();
    // The focus stays on the arrow, so a screen reader hears here where it is now.
    message.textContent = news === "step" ? `${nameAlone(camera)}: ${camera.spot}` : "";
  }

  // Who walks gets the next picture before the press, one ahead and only after the one on the screen. Runs each second.
  function loadAhead() {
    const camera = next.getCamera();
    if (
      getCamera() === null ||
      !walk.hasSteps() ||
      navigator.connection?.saveData ||
      isWaiting() ||
      camera === ahead
    ) {
      return;
    }
    ahead = camera;
    if (camera !== null) {
      loadPicture(camera);
    }
  }

  function leaveFilmsOut() {
    hasNoFilms = true;
    update();
  }

  return { show, update, loadAhead, leaveFilmsOut };
}
