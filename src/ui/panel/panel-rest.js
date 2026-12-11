// The panel rests out of sight after a few seconds with no mouse, touch or key, so the clock works as
// a widget or a wallpaper and the panel does not cover it. A move, a tap, a key or a focus brings it
// back. An installed app (full screen, no browser bars) starts with the panel at rest. The panel stays
// while the mouse is over it or the keyboard focus is in it.
// Resting only fades the panel and its Panel button (.panel-resting in styles.css). It is not the Hide
// button, so the hidden state that the browser remembers stays as it is.
// The time comes from performance.now, which the screenshot tool freezes, so there the panel never rests.

const REST_AFTER_SECONDS = 5;
const panelParts = [document.getElementById("panel"), document.getElementById("panel-show")];
let lastInputTime = performance.now();
// "mouse", "touch" or "pen", from the last pointer event.
let lastPointerType = "mouse";
// True from a tap on the faded panel or Panel button until its click: that tap only wakes them, so
// a button the visitor cannot see is not pressed. The parts of the faded panel take no press at all
// (styles.css), so the hour slider and the lists do not act on the tap either.
let isWakingTap = false;

function isInstalledApp() {
  return window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
}

function isResting() {
  return document.body.classList.contains("panel-resting");
}

// A touch screen keeps a "hover" on the last button it tapped, so only a mouse counts as over the
// panel. A click leaves the focus on its button too, so only a keyboard focus (:focus-visible) counts.
function isPanelInUse() {
  return panelParts.some((part) => {
    if (lastPointerType === "mouse" && part.matches(":hover")) {
      return true;
    }
    if (part.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) {
      return true;
    }
    return false;
  });
}

function wakePanel(event) {
  if (event.pointerType !== undefined) {
    lastPointerType = event.pointerType;
  }
  if (event.type === "pointerdown") {
    isWakingTap = isResting() && panelParts.some((part) => part.contains(event.target));
  }
  if (event.type === "keydown") {
    isWakingTap = false;
  }
  lastInputTime = performance.now();
  document.body.classList.remove("panel-resting");
}

function dropWakingClick(event) {
  if (!isWakingTap) {
    return;
  }
  isWakingTap = false;
  event.preventDefault();
  event.stopPropagation();
}

// Runs with the update of the panel, 5 times a second (see panel.js).
export function restPanelWhenIdle() {
  if (isPanelInUse()) {
    lastInputTime = performance.now();
    return;
  }
  if (performance.now() - lastInputTime >= REST_AFTER_SECONDS * 1000) {
    document.body.classList.add("panel-resting");
  }
}

export function startPanelRest() {
  // focusin too: a screen reader can move the focus into the panel with no key the page sees.
  for (const kind of ["pointermove", "pointerdown", "keydown", "wheel", "focusin"]) {
    document.addEventListener(kind, wakePanel, { capture: true, passive: true });
  }
  document.addEventListener("click", dropWakingClick, { capture: true });
  if (isInstalledApp()) {
    document.body.classList.add("panel-resting");
  }
}
