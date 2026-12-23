// "Go to my location": the question to the browser, and what the page shows until its answer.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];
const SYDNEY = {
  name: "Sydney",
  country: "Australia",
  latitude: -33.87,
  longitude: 151.21,
  timezone: "Australia/Sydney",
};

let getCurrentPosition;

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  document.body.innerHTML = PAGE_HTML;
  getCurrentPosition = vi.fn();
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition },
  });
  await import("../src/ui/home-button.js");
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete navigator.geolocation;
});

const button = () => document.getElementById("home-button");
const isAsking = () => button().classList.contains("is-asking");

describe("the button of my location", () => {
  it("stops asking when the answer comes while a searched city shows, and goes there with the next click", async () => {
    const { pickCity } = await import("../src/ui/city-search.js");
    const { place } = await import("../src/place/place.js");
    button().click();
    expect(isAsking()).toBe(true);
    pickCity(SYDNEY);
    const [onLocation] = getCurrentPosition.mock.calls[0];
    onLocation({ coords: { latitude: 60.39, longitude: 5.32 } });
    expect(isAsking()).toBe(false);
    expect(place.latitude).toBe(SYDNEY.latitude);
    button().click();
    expect(place.latitude).toBe(60.39);
    expect(isAsking()).toBe(false);
  });

  it("does not wait for ever for a location that never comes", () => {
    button().click();
    const [, onError, { timeout }] = getCurrentPosition.mock.calls[0];
    expect(timeout).toBeLessThanOrEqual(30000);
    onError({ code: 3, PERMISSION_DENIED: 1 });
    expect(isAsking()).toBe(false);
    expect(document.getElementById("home-message").textContent).toMatch(/did not come/);
  });

  it("names the way on when no location comes: the city search", () => {
    document.getElementById("menu-button").click();
    button().click();
    const [, onError] = getCurrentPosition.mock.calls[0];
    onError({ code: 1, PERMISSION_DENIED: 1 });
    const message = document.getElementById("home-message");
    expect(message.textContent).toMatch(/does not share your location.*search for your city/i);
    message.querySelector("button").click();
    expect(document.getElementById("city-search").hidden).toBe(false);
    // The open menu hides the search on a small screen.
    expect(document.getElementById("menu").hidden).toBe(true);
    expect(document.activeElement).toBe(document.getElementById("city-input"));
    expect(message.textContent).toBe("");
  });
});
