// The camera in a tour: it glides from season to season, but jumps for a visitor who asked the system
// for less motion (prefers-reduced-motion). A camera that jumps does not move between the jumps, so the
// page can draw at the still frame rate (see frame-rate.js).

import { afterEach, describe, expect, it, vi } from "vitest";
import { isCameraMoving, updateCamera } from "../src/background/world/camera.js";

function askForLessMotion(isAsked) {
  vi.stubGlobal("matchMedia", (query) => ({
    matches: isAsked && query.includes("prefers-reduced-motion"),
  }));
}

function startTour() {
  history.replaceState(null, "", "/?tour=slow");
  updateCamera("autumn", 0);
  updateCamera("autumn", 1);
}

describe("isCameraMoving in a tour", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    history.replaceState(null, "", "/");
  });

  it("is true while the tour glides", () => {
    askForLessMotion(false);
    startTour();
    expect(isCameraMoving()).toBe(true);
  });

  it("is false while the tour jumps for a visitor who asked for less motion", () => {
    askForLessMotion(true);
    startTour();
    expect(isCameraMoving()).toBe(false);
  });
});
