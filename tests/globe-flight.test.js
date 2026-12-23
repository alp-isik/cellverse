// @vitest-environment jsdom
// The way from the globe into a place, when the visitor picks another one while it runs.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LONDON = { latitude: 51.51, longitude: -0.13 };
const OSLO = { latitude: 59.91, longitude: 10.75 };

let globe;
let place;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["performance", "Date"] });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  history.replaceState(null, "", "/?globe");
  vi.resetModules();
  globe = await import("../src/world/globe/globe.js");
  ({ place } = await import("../src/place/place.js"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

const flyTo = (city) =>
  globe.zoomGlobeTo(city.latitude, city.longitude, () => Object.assign(place, city));

// Runs the way for some seconds, like the frames of the page do.
function fly(seconds) {
  for (let passed = 0; passed < seconds; passed += 0.02) {
    vi.advanceTimersByTime(20);
    globe.updateGlobeTransition();
  }
}

describe("the flight into a city", () => {
  it("goes to the city that was clicked last, also when the click comes on the way", () => {
    flyTo(LONDON);
    globe.startGlobeZoom();
    fly(0.6);
    expect(globe.isGlobeShown()).toBe(true);
    flyTo(OSLO);
    expect(place).toMatchObject(OSLO);
    // The scene of the new city has to be there first.
    expect(globe.isGlobeWaitingForScene()).toBe(true);
    globe.startGlobeZoom();
    fly(3);
    expect(globe.isGlobeZooming()).toBe(false);
    expect(globe.isGlobeShown()).toBe(false);
    expect(place).toMatchObject(OSLO);
  });

  it("does not wait again when the scene shows already", () => {
    flyTo(LONDON);
    globe.startGlobeZoom();
    fly(1.8);
    expect(globe.isGlobeShown()).toBe(false);
    flyTo(OSLO);
    expect(place).toMatchObject(OSLO);
    expect(globe.isGlobeWaitingForScene()).toBe(false);
  });
});
