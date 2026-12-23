// @vitest-environment jsdom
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

const LISBON = { latitude: 38.72, longitude: -9.13 };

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
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete navigator.geolocation;
});

const button = () => document.getElementById("home-button");
const isAsking = () => button().classList.contains("is-asking");
const isLit = () => button().getAttribute("aria-current") === "location";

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

describe("the place that another tab of the browser found", () => {
  // The page looks at the place a few times a second.
  async function openTabThen(work) {
    vi.useFakeTimers();
    vi.resetModules();
    document.body.innerHTML = PAGE_HTML;
    await import("../src/ui/home-button.js");
    const { place } = await import("../src/place/place.js");
    work();
    vi.advanceTimersByTime(300);
    return place;
  }

  const findInOtherTab = () => localStorage.setItem("digitalClockPlace", JSON.stringify(LISBON));

  it("does not move this tab, and its button is not lit over another city", async () => {
    const place = await openTabThen(findInOtherTab);
    expect(place.name).toBe("Oslo, Norway");
    expect(isLit()).toBe(false);
    expect(button().getAttribute("aria-label")).toBe("Go to my location");
  });

  it("shows here after a click, with no new question, and the button is lit", async () => {
    const place = await openTabThen(findInOtherTab);
    button().click();
    expect(place).toMatchObject(LISBON);
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(isLit()).toBe(true);
  });

  it("shows here after a click on a searched city too", async () => {
    const { pickCity } = await import("../src/ui/city-search.js");
    const { place } = await import("../src/place/place.js");
    pickCity(SYDNEY);
    findInOtherTab();
    button().click();
    expect(place).toMatchObject({ ...LISBON, isSearchedCity: false });
    expect(isLit()).toBe(true);
  });
});

describe("a browser that saves nothing", () => {
  beforeEach(() => {
    const block = () => {
      throw new DOMException("no", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(block);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(block);
  });

  it("has a lit button at home, also after a searched city, and asks only once", async () => {
    const { pickCity } = await import("../src/ui/city-search.js");
    const { place } = await import("../src/place/place.js");
    button().click();
    const [onLocation] = getCurrentPosition.mock.calls[0];
    onLocation({ coords: LISBON });
    expect(place).toMatchObject(LISBON);
    expect(isLit()).toBe(true);
    pickCity(SYDNEY);
    button().click();
    expect(place).toMatchObject(LISBON);
    expect(isLit()).toBe(true);
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });
});
