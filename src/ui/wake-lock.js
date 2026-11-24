// Keeps the screen on while the clock runs as an installed app (from "Install" in Chrome or Edge, or
// "Add to Home Screen" on a phone), so it can stand as a clock. In a normal browser tab it does nothing,
// so the computer can still sleep. It uses the Screen Wake Lock API, where the browser has it.

// True when the page runs as an installed app, without the browser's address bar.
function isInstalledApp() {
  if (window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches) {
    return true;
  }
  return false;
}

// The browser lets go of the lock when the page is hidden, so it is asked for again when the page
// shows. If the browser says no, for example on low battery, the screen just sleeps as usual.
async function keepScreenOn() {
  if (document.visibilityState !== "visible") {
    return;
  }
  try {
    await navigator.wakeLock.request("screen");
  } catch {
    // No lock this time.
  }
}

if (isInstalledApp() && "wakeLock" in navigator) {
  keepScreenOn();
  document.addEventListener("visibilitychange", keepScreenOn);
}
