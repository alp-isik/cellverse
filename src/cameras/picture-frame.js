// The frame of one picture or video of a camera. It fills the window. One that would grow too much for that shows whole and sharp in the
// middle, and the same picture lies behind it, soft and dark, over the whole window. page.css draws both ways.
//
// A picture grows at most so many times: further it is only a blur.
const MOST_GROWTH = 2.5;
// Where the best part of a picture is, when its camera does not say it.
const MIDDLE = 0.5;

// size and room: { width, height } in pixels.
export const isTooSmallFor = (size, room) =>
  Math.max(room.width / size.width, room.height / size.height) > MOST_GROWTH;

// How much of the picture shows: page.css puts the crop outside of the window.
export function getShownSize({ width, height }, { top = 0, right = 0, bottom = 0, left = 0 }) {
  return {
    width: (width * (100 - left - right)) / 100,
    height: (height * (100 - top - bottom)) / 100,
  };
}

// content: the <img> or the <video>. size: its own width and height. backdrop: the address of the picture that lies behind it when it is
// small. isWhole: its source asks that it always shows whole. isSoft: a first look that fills the window until the sharp one comes.
export function createPictureFrame(
  content,
  { size, backdrop, crop = {}, focus = MIDDLE, isWhole, isSoft },
) {
  const element = document.createElement("div");
  element.className = "picture";
  const shown = getShownSize(size, crop);
  const { top = 0, right = 0, bottom = 0, left = 0 } = crop;
  const values = {
    top: top / 100,
    right: right / 100,
    bottom: bottom / 100,
    left: left / 100,
    ratio: shown.width / shown.height,
    focus,
    "most-width": `${shown.width * MOST_GROWTH}px`,
  };
  for (const [name, value] of Object.entries(values)) {
    element.style.setProperty(`--${name}`, value);
  }
  content.classList.toggle("is-blurred", isSoft);
  element.classList.toggle("is-whole", isWhole);
  element.append(content);

  const mayBeSmall = !isWhole && !isSoft;
  if (mayBeSmall) {
    const behind = new Image();
    behind.src = backdrop;
    behind.alt = "";
    behind.className = "backdrop";
    element.prepend(behind);
  }

  return {
    element,
    // room: the window now. It runs again when the window changes.
    fit(room) {
      element.classList.toggle("is-small", mayBeSmall && isTooSmallFor(shown, room));
    },
  };
}
