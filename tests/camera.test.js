// The camera in a tour: it glides from season to season, but goes in steps where a scene is painted (it has no join)
// and for a visitor who asked the system for less motion (prefers-reduced-motion). A camera that jumps does not move between the jumps, so the
// page can draw at the still frame rate (see frame-rate.js).

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  camera,
  getSceneAt,
  getSceneInView,
  getSeasonNearCamera,
  getSeasonShareInView,
  isCameraMoving,
  updateCamera,
} from "../src/world/camera.js";
import { isPaintedScene } from "../src/painted/painted-scenes.js";
import { SCENES } from "../src/world/scenes/scene-table.js";

function askForLessMotion(isAsked) {
  vi.stubGlobal("matchMedia", (query) => ({
    matches: isAsked && query.includes("prefers-reduced-motion"),
  }));
}

function startTour(address = "/?tour=slow&painted=off") {
  history.replaceState(null, "", address);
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

  it("is false while the tour stands on a painted scene, and the tour steps to the next one after 20 seconds", () => {
    askForLessMotion(false);
    startTour("/?tour=slow");
    const first = getSceneInView();
    expect(isPaintedScene(first)).toBe(true);
    expect(isCameraMoving()).toBe(false);
    updateCamera("autumn", 19.5);
    expect(getSceneInView()).toBe(first);
    updateCamera("autumn", 20.5);
    expect(getSceneInView()).not.toBe(first);
    expect(Number.isInteger(camera.position)).toBe(true);
    expect(isCameraMoving()).toBe(false);
  });
});

describe("the camera on the way to another season", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    history.replaceState(null, "", "/");
  });

  it("slides between two drawn scenes, and is there at once when one of them is painted", () => {
    askForLessMotion(false);
    history.replaceState(null, "", "/?painted=off");
    updateCamera("autumn", 0);
    updateCamera("autumn", 9);
    updateCamera("winter", 10);
    updateCamera("winter", 11);
    expect(isCameraMoving()).toBe(true);
    updateCamera("winter", 20);

    history.replaceState(null, "", "/");
    updateCamera("autumn", 30);
    expect(isCameraMoving()).toBe(false);
    expect(SCENES[getSceneInView()].season).toBe("autumn");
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
