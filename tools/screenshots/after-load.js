// Loads after the clock's own scripts, before the first frame (see take-screenshots.js).
// ?cam= puts the camera at a position, for example 0.5 for the join between summer and autumn.
// Use it with ?tour=paused, so the camera stays there.
// ?keys= presses keys for the demo panel, for example ?keys=3,ArrowRight.

const screenshotParams = new URLSearchParams(window.location.search);

if (screenshotParams.has("cam")) {
  camera.position = Number(screenshotParams.get("cam"));
}

if (screenshotParams.has("keys")) {
  screenshotParams.get("keys").split(",").forEach((key) => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: key }));
  });
}
