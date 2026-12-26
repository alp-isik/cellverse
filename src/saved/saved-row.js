// One row of the list of the saved cameras: its picture, its name, the time and the temperature there, and a star that takes it out. A camera that was taken
// out keeps its row, dimmed, with "Undo" in place of the star, so nothing jumps under the finger.
import { getShownSize } from "../cameras/picture-frame.js";
import { getTilePicture } from "../data/camera-pictures.js";
import { nameAlone } from "../places/places.js";
import { formatTime } from "../screen/clock.js";
import { createTemperature } from "../screen/temperature.js";

const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.0 3.6L14.4 9.3L20.6 9.8L15.9 13.9L17.3 19.9L12.0 16.7L6.7 19.9L8.1 13.9L3.4 9.8L9.6 9.3z"/></svg>';

function make(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function makeButton(className, ...children) {
  const button = make("button", className, ...children);
  button.type = "button";
  return button;
}

// The part of a picture that its camera shows. Not every browser can crop an <img>.
function cutOut(image, crop) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const { top = 0, left = 0 } = crop;
  const cut = Object.assign(
    document.createElement("canvas"),
    getShownSize({ width, height }, crop),
  );
  cut.getContext("2d").drawImage(image, (-width * left) / 100, (-height * top) / 100);
  return cut;
}

// open(): goes to the camera. toggle(): takes it out, or puts it back.
export function createSavedRow(camera, { open, toggle }) {
  const tile = make("span", "saved-picture");
  const detail = make("span", "saved-detail");
  const words = make("span", "saved-words", make("span", "", nameAlone(camera)), detail);
  const time = make("span", "saved-time");
  const warmth = make("span", "saved-warmth");
  const now = make("span", "saved-now", time, warmth);
  const line = makeButton("saved-line", tile, words, now);
  const star = makeButton("saved-star");
  const item = make("li", "", line, star);
  line.addEventListener("click", open);
  star.addEventListener("click", toggle);

  return {
    camera,
    item,
    showDetail: (text) => (detail.textContent = text),
    showTime: (date) => (time.textContent = formatTime(date, camera.zone)),
    // degrees: null when nobody knows.
    showTemperature: (degrees) =>
      warmth.replaceChildren(...(degrees === null ? [] : [createTemperature(degrees)])),
    showSaved(isSaved) {
      item.classList.toggle("is-out", !isSaved);
      star.setAttribute(
        "aria-label",
        isSaved ? `Take ${camera.name} out of the list` : `Undo: keep ${camera.name}`,
      );
      if (isSaved) {
        star.innerHTML = STAR;
      } else {
        star.textContent = "Undo";
      }
    },
    // Without a picture the dark tile stays. A source that wants a click on its picture to open its own page gives none here, because a
    // click on a row goes to the camera in the app.
    async loadPicture() {
      if (camera.page !== undefined) {
        return;
      }
      const { crop, focus = 0.5, isWhole } = camera;
      const image = new Image();
      image.alt = "";
      try {
        image.src = (await getTilePicture(camera)).address;
        await image.decode();
        const picture = crop === undefined ? image : cutOut(image, crop);
        picture.classList.toggle("is-whole", isWhole === true);
        picture.style.objectPosition = `${focus * 100}% 50%`;
        tile.append(picture);
      } catch {
        // The source is down, or sends a card in place of a picture.
      }
    },
  };
}
