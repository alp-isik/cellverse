// The camera in a tour: it glides from season to season, but jumps for a visitor who asked the system
// for less motion (prefers-reduced-motion). A camera that jumps does not move between the jumps, so the
// page can draw at the still frame rate (see frame-rate.js). And the sink after a zoom from the globe.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  camera,
  getSceneAt,
  getSeasonNearCamera,
  getSeasonShareInView,
  getSinkSteps,
  isCameraMoving,
  startCameraSink,
  updateCamera,
  updateCameraSink,
} from "../src/background/world/camera.js";
import { SCENES } from "../src/background/world/scenes.js";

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

// The sky follows the camera: the northern lights of winter fade in as the camera slides onto winter.
describe("getSeasonShareInView and getSeasonNearCamera", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    history.replaceState(null, "", "/");
  });

  // The index of winter in the ring of the test place: summer, autumn, winter and spring.
  function getWinterIndex() {
    askForLessMotion(false);
    updateCamera("winter", 0);
    for (let index = 0; index < 4; index++) {
      if (SCENES[getSceneAt(index)].season === "winter") {
        return index;
      }
    }
    throw new Error("The test place has no winter.");
  }

  it("is 1 on winter, a half in the middle of the join, and 0 on the next season", () => {
    const winterIndex = getWinterIndex();
    camera.position = winterIndex;
    expect(getSeasonShareInView("winter", new Date())).toBe(1);
    camera.position = winterIndex - 0.5;
    expect(getSeasonShareInView("winter", new Date())).toBe(0.5);
    camera.position = winterIndex - 1;
    expect(getSeasonShareInView("winter", new Date())).toBe(0);
    expect(getSeasonShareInView(SCENES[getSceneAt(winterIndex - 1)].season, new Date())).toBe(1);
  });

  it("counts the short way around the ring", () => {
    const winterIndex = getWinterIndex();
    camera.position = winterIndex + 4 - 0.25;
    expect(getSeasonShareInView("winter", new Date())).toBe(0.75);
  });

  it("gives the season of the scene closest to the camera, also during a slide", () => {
    const winterIndex = getWinterIndex();
    camera.position = winterIndex - 0.4;
    expect(getSeasonNearCamera(new Date())).toBe("winter");
    camera.position = winterIndex - 0.6;
    expect(getSeasonNearCamera(new Date())).not.toBe("winter");
  });
});

// After a zoom from the globe, the scene opens with the camera 60 grid steps up at the sky, and the
// camera sinks down to the normal view in 1 second, fast at first: 60 * (1 - share) squared.
describe("the sink after a zoom from the globe", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    camera.isSinkWaiting = false;
    camera.sinkStartTime = null;
  });

  it("starts 60 steps up, has a quarter of it left at half time, and ends at 0", () => {
    expect(getSinkSteps(0)).toBe(60);
    expect(getSinkSteps(0.5)).toBe(15);
    expect(getSinkSteps(0.9)).toBeCloseTo(0.6);
    expect(getSinkSteps(1)).toBe(0);
    expect(getSinkSteps(5)).toBe(0);
  });

  it("starts on the next frame of the scene, and moves the camera until it ends", () => {
    askForLessMotion(false);
    camera.slideSeconds = 0;
    camera.isTouring = false;
    startCameraSink();
    expect(isCameraMoving()).toBe(true);
    // The first frame of the new place came 3 seconds later: the sink starts there.
    expect(updateCameraSink(3)).toBe(60);
    expect(updateCameraSink(3.5)).toBe(15);
    expect(isCameraMoving()).toBe(true);
    expect(updateCameraSink(4)).toBe(0);
    expect(isCameraMoving()).toBe(false);
    expect(updateCameraSink(5)).toBe(0);
  });

  it("does not sink for a visitor who asked for less motion", () => {
    askForLessMotion(true);
    camera.slideSeconds = 0;
    camera.isTouring = false;
    startCameraSink();
    expect(isCameraMoving()).toBe(false);
    expect(updateCameraSink(3)).toBe(0);
  });
});
