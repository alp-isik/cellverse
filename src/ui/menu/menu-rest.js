// The page works as a wallpaper: after a few seconds with no mouse, touch or key, the menu closes, and the round buttons, the arrows
// through the scenes and the mouse arrow fade out (.resting in corner.css). A move, a tap, a key or a focus brings them back. A tap
// on a button that has faded out presses it too: people know where it was. The menu stays while the mouse is over it or the
// keyboard focus is in it. An installed app (full screen, no browser bars) starts at rest.
// The time comes from performance.now, which the screenshot tool freezes, so there nothing rests.

import { isInstalledApp } from "../../core/device.js";

const REST_AFTER_SECONDS = 5;
// Somebody reads in an open menu, also with a finger that touches nothing.
const CLOSE_AFTER_SECONDS = 15;
// Reading More or About and typing in the search take longer. Then the page is a wallpaper again.
const READ_SECONDS = 180;
const menu = document.getElementById("menu");
const morePage = document.getElementById("menu-extra");
const citySearch = document.getElementById("city-search");
// The arrows and the round buttons.
const corner = document.getElementById("corner");
let lastInputTime = performance.now();
// "mouse", "touch" or "pen", from the last pointer event.
let lastPointerType = "mouse";

// A touch screen keeps a "hover" on the last button it tapped, so only a mouse counts as over the
// menu. A click leaves the focus on its button too, so only a keyboard focus (:focus-visible) counts.
function isMenuInUse() {
  return [menu, corner].some((part) => {
    if (lastPointerType === "mouse" && part.matches(":hover")) {
      return true;
    }
    if (part.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) {
      return true;
    }
    return false;
  });
}

// True while a page or a box is open that somebody reads or types in.
function isReading() {
  const isMoreOpen = !menu.hidden && !morePage.hidden;
  return isMoreOpen || !citySearch.hidden;
}

function wake(event) {
  if (event.pointerType !== undefined) {
    lastPointerType = event.pointerType;
  }
  lastInputTime = performance.now();
  document.body.classList.remove("resting");
}

let closeMenu = () => {};

// Runs with the update of the menu, 5 times a second (see menu.js).
export function restWhenIdle() {
  if (isMenuInUse()) {
    lastInputTime = performance.now();
    return;
  }
  const idleSeconds = (performance.now() - lastInputTime) / 1000;
  if (isReading() && idleSeconds < READ_SECONDS) {
    return;
  }
  if (!menu.hidden && idleSeconds >= CLOSE_AFTER_SECONDS) {
    closeMenu();
  }
  if (menu.hidden && idleSeconds >= REST_AFTER_SECONDS) {
    document.body.classList.add("resting");
  }
}

// close: closes the menu.
export function startMenuRest(close) {
  closeMenu = close;
  // focusin too: a screen reader can move the focus into the menu with no key the page sees. And touchmove: a finger that scrolls
  // in the menu sends no pointer events.
  for (const kind of ["pointermove", "pointerdown", "touchmove", "keydown", "wheel", "focusin"]) {
    document.addEventListener(kind, wake, { capture: true, passive: true });
  }
  if (isInstalledApp()) {
    document.body.classList.add("resting");
  }
}
