// The page works as a wallpaper: after a few seconds with no mouse, touch or key, the menu closes, and its button, the
// sound button, the globe button, the arrows through the scenes and the mouse arrow fade out (.resting in menu.css). A
// move, a tap, a key or a focus brings them back. The menu stays while the mouse is over it or the keyboard focus is in
// it. An installed app (full screen, no browser bars) starts at rest.
// The time comes from performance.now, which the screenshot tool freezes, so there nothing rests.

import { isInstalledApp } from "../../core/device.js";

const REST_AFTER_SECONDS = 5;
// Somebody reads in an open menu, also with a finger that touches nothing.
const CLOSE_AFTER_SECONDS = 15;
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const sceneSwitch = document.getElementById("scene-switch");
const globeButton = document.getElementById("globe-button");
const soundButton = document.getElementById("sound-button");
const restingParts = [menuButton, soundButton, globeButton, sceneSwitch];
let lastInputTime = performance.now();
// "mouse", "touch" or "pen", from the last pointer event.
let lastPointerType = "mouse";
// True from a tap on the faded button until its click: that tap only wakes it, so a button the visitor cannot see is
// not pressed.
let isWakingTap = false;

function isResting() {
  return document.body.classList.contains("resting");
}

// A touch screen keeps a "hover" on the last button it tapped, so only a mouse counts as over the
// menu. A click leaves the focus on its button too, so only a keyboard focus (:focus-visible) counts.
function isMenuInUse() {
  return [menu, ...restingParts].some((part) => {
    if (lastPointerType === "mouse" && part.matches(":hover")) {
      return true;
    }
    if (part.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) {
      return true;
    }
    return false;
  });
}

function wake(event) {
  if (event.pointerType !== undefined) {
    lastPointerType = event.pointerType;
  }
  if (event.type === "pointerdown") {
    isWakingTap = isResting() && restingParts.some((part) => part.contains(event.target));
  }
  if (event.type === "keydown") {
    isWakingTap = false;
  }
  lastInputTime = performance.now();
  document.body.classList.remove("resting");
}

function dropWakingClick(event) {
  if (!isWakingTap) {
    return;
  }
  isWakingTap = false;
  event.preventDefault();
  event.stopPropagation();
}

let closeMenu = () => {};

// Runs with the update of the menu, 5 times a second (see menu.js).
export function restWhenIdle() {
  if (isMenuInUse()) {
    lastInputTime = performance.now();
    return;
  }
  const idleSeconds = (performance.now() - lastInputTime) / 1000;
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
  // focusin too: a screen reader can move the focus into the menu with no key the page sees.
  for (const kind of ["pointermove", "pointerdown", "keydown", "wheel", "focusin"]) {
    document.addEventListener(kind, wake, { capture: true, passive: true });
  }
  document.addEventListener("click", dropWakingClick, { capture: true });
  if (isInstalledApp()) {
    document.body.classList.add("resting");
  }
}
