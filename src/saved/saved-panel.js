// The star with the number of saved cameras at the top right of the globe, and the list that it opens: a click on a camera goes there, its star takes it out, and "Play these" starts a
// tour of them.
import { createWeatherWatchOfAll } from "../data/weather.js";
import { nameAlone } from "../places/places.js";
import { createSavedRow } from "./saved-row.js";

const get = (id) => document.getElementById(id);
const [box, button, count, panel, list, empty, message, playButton, tourButton] = [
  "saved",
  "saved-button",
  "saved-count",
  "saved-panel",
  "saved-list",
  "saved-empty",
  "saved-message",
  "saved-play",
  "tour",
].map(get);

const HOW_TO_SAVE = "Nothing here yet. Open a camera and press its star.";
const NOT_LOADED = "The cameras are still on their way.";

// hasCameras: false as long as the cameras have not loaded. describeCountry(camera): "Finland". windowStep: the step of the open list
// in the history (../screen/window-step.js).
export function createSavedPanel({
  savedList,
  hasCameras,
  describeCountry,
  goToCamera,
  play,
  windowStep,
}) {
  // What the open list shows, also the cameras that were taken out since it opened.
  let rows = [];

  // Only the rows in view ask for their picture: some sources have only a large one.
  const pictures = new IntersectionObserver(
    (entries) => {
      for (const { target } of entries.filter(({ isIntersecting }) => isIntersecting)) {
        pictures.unobserve(target);
        rows.find(({ item }) => item === target)?.loadPicture();
      }
    },
    { root: panel },
  );

  function toggle(camera) {
    if (savedList.has(camera)) {
      savedList.toggle(camera);
      message.textContent = `${nameAlone(camera)} is not saved any more.`;
    } else {
      savedList.putBack(
        camera,
        rows.map((row) => row.camera),
      );
      message.textContent = `${nameAlone(camera)} is saved.`;
    }
  }

  function toRow(camera) {
    const row = createSavedRow(camera, {
      open() {
        close();
        // Then the title of the camera gets the focus, and a screen reader says where we are.
        button.blur();
        goToCamera(camera);
      },
      toggle: () => toggle(camera),
    });
    pictures.observe(row.item);
    return row;
  }

  function showTimes() {
    const now = new Date();
    rows.forEach((row) => row.showTime(now));
  }

  // The answers come in the order of the rows: with a new row the watch starts again.
  const weather = createWeatherWatchOfAll((answers) =>
    rows.forEach((row, i) => row.showTemperature(answers && answers[i].degrees)),
  );

  function show() {
    const cameras = hasCameras() ? savedList.getCameras() : [];
    const added = cameras.filter((camera) => rows.every((row) => row.camera !== camera)).map(toRow);
    rows = [...added, ...rows];
    list.prepend(...added.map(({ item }) => item));
    for (const { camera, showDetail, showSaved } of rows) {
      // Some places have more than one camera: then the line says which one it is.
      const hasTwin = rows.some(
        ({ camera: other }) => other !== camera && other.name === camera.name,
      );
      showDetail(hasTwin ? camera.spot : describeCountry(camera));
      showSaved(savedList.has(camera));
    }
    showTimes();
    if (added.length > 0) {
      weather.watch(rows.map(({ camera }) => camera));
    }
    list.hidden = rows.length === 0;
    empty.hidden = rows.length > 0;
    empty.textContent = hasCameras() ? HOW_TO_SAVE : NOT_LOADED;
    playButton.hidden = cameras.length < 2;
  }

  function open() {
    pictures.disconnect();
    rows = [];
    list.replaceChildren();
    message.textContent = "";
    show();
    panel.show();
    list.querySelector("button")?.focus();
    button.setAttribute("aria-expanded", true);
    windowStep.open();
  }

  // The browser gives the focus back to the button.
  function close() {
    if (!panel.open) {
      return;
    }
    panel.close();
    weather.watch(null);
    button.setAttribute("aria-expanded", false);
    windowStep.leave();
  }

  button.addEventListener("click", () => (panel.open ? close() : open()));
  playButton.addEventListener("click", () => {
    close();
    // The same button stops it, and it lets the screen go quiet.
    tourButton.focus();
    play();
  });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.open) {
      event.stopPropagation();
      close();
    }
  });
  box.addEventListener("focusout", ({ relatedTarget }) => {
    if (panel.open && relatedTarget !== null && !box.contains(relatedTarget)) {
      close();
    }
  });
  addEventListener("pointerdown", ({ target }) => {
    if (panel.open && !box.contains(target)) {
      close();
    }
  });

  function showAgain() {
    const number = hasCameras() ? savedList.getCameras().length : 0;
    count.textContent = number || "";
    button.classList.toggle("is-filled", number > 0);
    button.setAttribute("aria-label", `Saved cameras: ${number}`);
    if (panel.open) {
      show();
    }
  }

  // The button Back of the browser.
  addEventListener("popstate", close);
  savedList.onChange(showAgain);
  return {
    close,
    // For who opened it before the lists were here.
    listsHaveCome: showAgain,
    // Runs each second.
    update() {
      if (panel.open) {
        showTimes();
        weather.update();
      }
    },
  };
}
