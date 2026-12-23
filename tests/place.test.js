// @vitest-environment jsdom
// The place the page shows: the name of the visitor's own place, and the location the browser gives.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  askBrowserForLocation,
  askForRealLocation,
  findMissingPlaceName,
  findRealPlaceName,
  hasSavedPlace,
  place,
} from "../src/place/place.js";
import {
  getCurrentHour,
  getPageTime,
  getShownUtcOffsetMinutes,
  jumpToHour,
  resetPageTime,
  setShownTimeZone,
} from "../src/core/time.js";

const OSLO = { latitude: 59.91, longitude: 10.75 };

afterEach(() => {
  place.latitude = OSLO.latitude;
});

describe("findMissingPlaceName", () => {
  const BERGEN = {
    name: "Bergen",
    country: "Norway",
    country_code: "NO",
    latitude: 60.39,
    longitude: 5.32,
    population: 285911,
  };

  // A fetch with the answers of BigDataCloud and the Open-Meteo city search for Bergen.
  function fetchForBergen() {
    return vi.fn(async (address) => {
      if (address.includes("bigdatacloud")) {
        return {
          ok: true,
          json: async () => ({ city: "Bergen", countryName: "Norway", countryCode: "NO" }),
        };
      }
      return { ok: true, json: async () => ({ results: [BERGEN] }) };
    });
  }

  // A browser that gives the location of Bergen, with this answer to the question for the permission.
  function giveBrowser(permissionState) {
    const getCurrentPosition = vi.fn((onLocation) => onLocation({ coords: BERGEN }));
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: { query: async () => ({ state: permissionState }) },
    });
    return getCurrentPosition;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    delete navigator.geolocation;
    delete navigator.permissions;
    place.longitude = OSLO.longitude;
    place.isSearchedCity = false;
  });

  it("asks again for the name of the own place after a failed lookup, until it is known", async () => {
    giveBrowser("granted");
    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await findRealPlaceName({ isJustGiven: true });
    expect(place.name).toBe("60.39° N, 5.32° E");

    const fakeFetch = fetchForBergen();
    vi.stubGlobal("fetch", fakeFetch);
    findMissingPlaceName();
    await vi.waitFor(() => expect(place.name).toBe("Bergen, Norway"));
    const callCount = fakeFetch.mock.calls.length;
    findMissingPlaceName();
    expect(fakeFetch).toHaveBeenCalledTimes(callCount);
  });

  // The rule of BigDataCloud: only the location that the browser has just given (see geocoding.js).
  it("never gives BigDataCloud a saved place, also not when its name is missing", async () => {
    const getCurrentPosition = giveBrowser("prompt");
    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    const fakeFetch = fetchForBergen();
    vi.stubGlobal("fetch", fakeFetch);
    await findRealPlaceName();
    await findMissingPlaceName();
    expect(place.name).toBe("60.39° N, 5.32° E");
    expect(fakeFetch).not.toHaveBeenCalled();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  // A laptop that moved: the saved place shows first, and the browser gives the new place while the
  // name of the saved place is still on its way.
  it("keeps the name of the new place when the name of the old place comes later", async () => {
    place.latitude = 59.75;
    place.longitude = 10.2;
    let answerDrammen;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((resolve) => (answerDrammen = resolve))),
    );
    const drammenLookup = findRealPlaceName({ isJustGiven: true });

    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    vi.stubGlobal("fetch", fetchForBergen());
    await findRealPlaceName({ isJustGiven: true });
    expect(place.name).toBe("Bergen, Norway");

    const drammen = { ...BERGEN, name: "Drammen", latitude: 59.74, longitude: 10.2 };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ results: [drammen] }) })),
    );
    answerDrammen({
      ok: true,
      json: async () => ({ city: "Drammen", countryName: "Norway", countryCode: "NO" }),
    });
    await drammenLookup;
    expect(place.name).toBe("Bergen, Norway");
    expect(place.city.name).toBe("Bergen");
  });

  it("does not ask while a searched city shows", async () => {
    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await findRealPlaceName({ isJustGiven: true });

    const fakeFetch = fetchForBergen();
    vi.stubGlobal("fetch", fakeFetch);
    place.isSearchedCity = true;
    findMissingPlaceName();
    expect(fakeFetch).not.toHaveBeenCalled();
  });
});

describe("the clock of the own place", () => {
  const TOKYO = {
    name: "Tokyo",
    country: "Japan",
    country_code: "JP",
    latitude: 35.69,
    longitude: 139.69,
    timezone: "Asia/Tokyo",
    population: 9733276,
  };
  const PORTLAND_IN_OREGON = {
    name: "Portland",
    country: "United States",
    country_code: "US",
    latitude: 45.52,
    longitude: -122.68,
    timezone: "America/Los_Angeles",
    population: 652503,
  };
  const getOffset = () => getShownUtcOffsetMinutes(new Date());
  const ownOffset = -new Date().getTimezoneOffset();

  // The saved place of a visitor, with its saved name, and the answer of the city search for that name.
  function savePlaceNear(name, countryCode, { latitude, longitude }, city) {
    localStorage.setItem("digitalClockPlace", JSON.stringify({ latitude, longitude }));
    const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    localStorage.setItem(
      "pixel-window place names",
      JSON.stringify({ [key]: { name, countryName: city.country, countryCode } }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ results: [city] }) })),
    );
  }

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    place.longitude = OSLO.longitude;
    setShownTimeZone(null);
    resetPageTime();
  });

  it("is the one of the place, not of a computer that is on a trip", async () => {
    savePlaceNear("Tokyo", "JP", TOKYO, TOKYO);
    askForRealLocation();
    await vi.waitFor(() => expect(place.city?.name).toBe("Tokyo"));
    expect(getOffset()).toBe(540);
  });

  it("keeps an hour that the visitor picked before the city was known", async () => {
    savePlaceNear("Tokyo", "JP", TOKYO, TOKYO);
    askForRealLocation();
    jumpToHour(3);
    await vi.waitFor(() => expect(getOffset()).toBe(540));
    expect(getCurrentHour(getPageTime())).toBeCloseTo(3, 2);
  });

  // The search gives the biggest city of a name first.
  it("stays the one of the computer when only a far city of the same name is found", async () => {
    const maine = { latitude: 43.66, longitude: -70.26 };
    savePlaceNear("Portland", "US", maine, PORTLAND_IN_OREGON);
    askForRealLocation();
    await vi.waitFor(() => expect(place.city?.name).toBe("Portland"));
    expect(getOffset()).toBe(ownOffset);
  });
});

describe("askForRealLocation", () => {
  // The weather line of a screen reader, as in index.html: a real location asks for its weather.
  beforeEach(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div id="weather-lines"><span id="weather-line"><svg class="weather-icon"><path></path></svg></span><span id="weather-text"></span></div>',
    );
  });

  afterEach(() => {
    document.getElementById("weather-lines").remove();
    delete navigator.geolocation;
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  // Nothing on the page needs more than about 100 m (OpenStreetMap gets 3 decimals), so the browser
  // keeps no more than that of where the visitor lives.
  it("saves the location rounded to about 100 m, and calls onFound", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    localStorage.clear();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onLocation) =>
          onLocation({ coords: { latitude: 60.391234, longitude: 5.324567 } }),
      },
    });
    const onFound = vi.fn();
    askBrowserForLocation(onFound);
    expect(JSON.parse(localStorage.getItem("digitalClockPlace"))).toEqual({
      latitude: 60.391,
      longitude: 5.325,
    });
    expect(onFound).toHaveBeenCalledTimes(1);
    expect(hasSavedPlace()).toBe(true);
  });

  // The browser asks the visitor only after a click on "My location" (see home-button.js).
  it("does not ask the visitor at load when nothing is saved", async () => {
    localStorage.clear();
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: { query: async () => ({ state: "prompt" }) },
    });
    askForRealLocation();
    await Promise.resolve();
    await Promise.resolve();
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(hasSavedPlace()).toBe(false);
    delete navigator.permissions;
  });

  it("says a no of the visitor, and asks again after a click, because the setting can change", () => {
    localStorage.setItem("digitalClockPlace", JSON.stringify("declined"));
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onLocation, onError) => onError({ code: 1, PERMISSION_DENIED: 1 }),
      },
    });
    const onFail = vi.fn();
    askBrowserForLocation(() => {}, onFail);
    expect(onFail).toHaveBeenCalledWith(true);
    expect(hasSavedPlace()).toBe(false);
  });

  describe("with a saved place", () => {
    const getCurrentPosition = vi.fn((onLocation) =>
      onLocation({ coords: { latitude: 63.43, longitude: 10.39 } }),
    );

    function setUpBrowser(permissionState) {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
      localStorage.setItem(
        "digitalClockPlace",
        JSON.stringify({ latitude: 60.391, longitude: 5.325 }),
      );
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: { getCurrentPosition },
      });
      Object.defineProperty(navigator, "permissions", {
        configurable: true,
        value: { query: async () => ({ state: permissionState }) },
      });
    }

    afterEach(() => {
      delete navigator.permissions;
      getCurrentPosition.mockClear();
      place.longitude = OSLO.longitude;
    });

    it("moves to the new place of a laptop that moved, when the permission is given", async () => {
      setUpBrowser("granted");
      askForRealLocation();
      expect(place.latitude).toBe(60.391);
      await vi.waitFor(() => expect(place.latitude).toBe(63.43));
      expect(JSON.parse(localStorage.getItem("digitalClockPlace"))).toEqual({
        latitude: 63.43,
        longitude: 10.39,
      });
    });

    it("does not ask the browser when the permission is not given for good", async () => {
      setUpBrowser("prompt");
      askForRealLocation();
      await Promise.resolve();
      await Promise.resolve();
      expect(getCurrentPosition).not.toHaveBeenCalled();
      expect(place.latitude).toBe(60.391);
    });
  });
});
