// The round button "Saved" and the list that it opens: a click on a camera goes there, and "Play these" starts a tour of them.
const get = (id) => document.getElementById(id);
const [box, button, panel, list, empty, playButton, tourButton] = [
  "saved",
  "saved-button",
  "saved-panel",
  "saved-list",
  "saved-empty",
  "saved-play",
  "tour",
].map(get);

const HOW_TO_SAVE = "Nothing here yet. Open a camera and press its star.";
const NOT_LOADED = "The cameras are still on their way.";

// hasCameras: false as long as the cameras have not loaded. describeCountry(camera): "Finland".
export function createSavedPanel({ savedList, hasCameras, describeCountry, goToCamera, play }) {
  function toItem(camera, _, cameras) {
    // Some places have more than one camera: then the line says which one it is.
    const hasTwin = cameras.some((other) => other !== camera && other.name === camera.name);
    const item = document.createElement("li");
    const line = document.createElement("button");
    line.type = "button";
    const words = [camera.name, hasTwin ? camera.spot : describeCountry(camera)].map((text) => {
      const span = document.createElement("span");
      span.textContent = text;
      return span;
    });
    line.append(...words);
    line.addEventListener("click", () => {
      close();
      // Then the title of the camera gets the focus, and a screen reader says where we are.
      button.blur();
      goToCamera(camera);
    });
    item.append(line);
    return item;
  }

  function show() {
    const cameras = hasCameras() ? savedList.getCameras() : [];
    const focused = [...list.querySelectorAll("button")].indexOf(document.activeElement);
    list.replaceChildren(...cameras.map(toItem));
    if (focused !== -1) {
      (list.querySelectorAll("button")[focused] ?? button).focus();
    }
    list.hidden = cameras.length === 0;
    empty.hidden = cameras.length > 0;
    empty.textContent = hasCameras() ? HOW_TO_SAVE : NOT_LOADED;
    playButton.hidden = cameras.length < 2;
  }

  function open() {
    show();
    panel.show();
    list.querySelector("button")?.focus();
    button.setAttribute("aria-expanded", true);
  }

  // The browser gives the focus back to the button.
  function close() {
    panel.close();
    button.setAttribute("aria-expanded", false);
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

  const showAgain = () => panel.open && show();
  savedList.onChange(showAgain);
  // For who opened it before the lists were here.
  return { listsHaveCome: showAgain };
}
