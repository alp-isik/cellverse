// The screen of a game: when nobody does anything, the buttons, the names and the mouse go away softly, and only the picture stays,
// with its place and its clock. Anything that someone does brings all of it back at once. page.css says what goes (.is-resting).
import { createRestClock } from "./rest-clock.js";

const STEP_MS = 500;
// A mouse on a table that shakes is nobody.
const MOVE_PIXELS = 4;
// The link over a camera picture is no button that someone looks for: the mouse may rest on it.
const PICTURE_LINK = "#picture-link";
// These are in view also on the quiet screen, so a press on them always counts.
const IN_VIEW = `${PICTURE_LINK}, .open-film`;
const CONTROLS = `a:not(${PICTURE_LINK}), button, input, [role=option]`;

const { body } = document;
const searchText = document.getElementById("search-text");
const tourButton = document.getElementById("tour");

// isTour, isLoading: ask the app. onRest: called when the screen goes quiet.
export function createQuietScreen({ isTour, isLoading, onRest }) {
  const clock = createRestClock(() => performance.now());
  let mouse = null;
  let isMouse = false;
  let isClickOff = false;

  // Who starts the tour leaves the mouse, or the focus, on its button, and leans back.
  const holds = (control) => control !== null && !(isTour() && control === tourButton);

  function isBusy() {
    const { activeElement: focused } = document;
    const isSearching = focused === searchText || searchText.value !== "";
    const hasPanel = document.querySelector("dialog[open]") !== null;
    const isFromKeyboard = focused.tabIndex >= 0 && focused.matches(":focus-visible");
    // A finger leaves its hover on the button.
    const underMouse = isMouse ? document.querySelector(`:is(${CONTROLS}):hover`) : null;
    return (
      isSearching ||
      hasPanel ||
      (isFromKeyboard && holds(focused)) ||
      holds(underMouse) ||
      isLoading()
    );
  }

  function wake({ target }) {
    clock.wake(target instanceof Element && target.closest(CONTROLS) !== null);
    body.classList.remove("is-resting");
  }

  setInterval(() => {
    const wasResting = clock.isResting();
    clock.step({ isBusy: isBusy(), isTour: isTour() });
    if (clock.isResting() && !wasResting) {
      body.classList.add("is-resting");
      onRest();
    }
  }, STEP_MS);

  // All of these come before the globe and the buttons hear of it.
  const listen = (type, act) => addEventListener(type, act, { capture: true });
  listen("wheel", wake);
  listen("input", wake);
  listen("keydown", (event) => {
    isClickOff = false;
    wake(event);
  });
  listen("focusin", (event) => {
    // Not the focus that a script gives to the title.
    if (event.target.tabIndex >= 0 && event.target.matches(":focus-visible")) {
      wake(event);
    }
  });
  listen("pointermove", (event) => {
    isMouse = event.pointerType === "mouse";
    const { clientX: x, clientY: y } = event;
    mouse ??= { x, y };
    if (Math.hypot(x - mouse.x, y - mouse.y) > MOVE_PIXELS) {
      mouse = { x, y };
      wake(event);
    } else if (clock.isResting()) {
      event.stopPropagation();
    }
  });
  // The first press only brings the screen back: nobody presses what they cannot see.
  listen("pointerdown", (event) => {
    isClickOff = clock.isResting() && !event.target.matches(IN_VIEW);
    if (isClickOff) {
      event.stopPropagation();
    }
    isMouse = event.pointerType === "mouse";
    wake(event);
  });
  listen("click", (event) => {
    if (isClickOff) {
      event.stopPropagation();
      event.preventDefault();
      isClickOff = false;
    }
  });

  // For a press that the page does not hear itself, such as on a film.
  return { wake: () => wake({ target: null }) };
}
