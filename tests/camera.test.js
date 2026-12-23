// @vitest-environment jsdom
// Which scene shows: the one of the season, and in a tour each one in turn. For a visitor who asked the system for less motion
// (prefers-reduced-motion), a tour from the address waits.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getTestValue } from "../src/core/test-values.js";
import {
  getSceneInView,
  getSeasonInView,
  pauseTourFromAddress,
  updateCamera,
} from "../src/world/camera.js";
import { SEASON_OF_SCENE } from "../src/world/season.js";

function askForLessMotion(isAsked) {
  vi.stubGlobal("matchMedia", (query) => ({
    matches: isAsked && query.includes("prefers-reduced-motion"),
  }));
}

function getSceneAt(season, time) {
  updateCamera(season, time);
  return getSceneInView();
}

afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
  // Ends the tour.
  updateCamera("autumn", 0);
});

describe("a tour", () => {
  it("goes to the next scene after 20 seconds, and around", () => {
    history.replaceState(null, "", "/?tour=slow");
    const first = getSceneAt("autumn", 0);
    expect(SEASON_OF_SCENE[first]).toBe("autumn");
    expect(getSceneAt("autumn", 19.5)).toBe(first);
    const others = [20.5, 40.5, 60.5].map((time) => getSceneAt("autumn", time));
    expect(new Set([first, ...others]).size).toBe(4);
    expect(getSceneAt("autumn", 80.5)).toBe(first);
  });

  it("says the season of its scene, not the one of the date", () => {
    history.replaceState(null, "", "/?tour=fast");
    updateCamera("autumn", 0);
    updateCamera("autumn", 5.5);
    expect(getSeasonInView(new Date(2026, 9, 15, 12))).toBe("winter");
  });

  it("goes on from the scene that shows when its speed changes, and stays there while it waits", () => {
    history.replaceState(null, "", "/?tour=slow");
    updateCamera("autumn", 0);
    const second = getSceneAt("autumn", 21);
    history.replaceState(null, "", "/?tour=fast");
    expect(getSceneAt("autumn", 22)).toBe(second);
    const third = getSceneAt("autumn", 27.5);
    expect(third).not.toBe(second);
    history.replaceState(null, "", "/?tour=paused");
    expect(getSceneAt("autumn", 90)).toBe(third);
  });

  it("from the address waits for a visitor who asked for less motion", () => {
    history.replaceState(null, "", "/?tour=slow");
    askForLessMotion(false);
    pauseTourFromAddress();
    expect(getTestValue("tour")).toBe("slow");
    askForLessMotion(true);
    pauseTourFromAddress();
    expect(getTestValue("tour")).toBe("paused");
  });
});

describe("another season", () => {
  it("shows at once", () => {
    expect(SEASON_OF_SCENE[getSceneAt("autumn", 0)]).toBe("autumn");
    expect(SEASON_OF_SCENE[getSceneAt("winter", 0.1)]).toBe("winter");
  });
});
