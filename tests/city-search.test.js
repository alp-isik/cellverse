// @vitest-environment jsdom
// The city search: Enter, the arrow keys, a slow ?city= link, the length of the name, and the way home.
// city-search.js finds its elements when it loads, so each test puts the page's elements in first and
// loads the files again (vi.resetModules).

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The parts of index.html that the search, the place name, the place and the weather use.
const PAGE_HTML = `
  <canvas id="background"></canvas>
  <div id="place-area">
    <button id="place" type="button">
      <span id="place-text"></span>
    </button>
    <form id="city-search" hidden>
      <input id="city-input" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="city-choices">
      <ul id="city-choices" role="listbox"></ul>
      <span id="city-message" role="status"></span>
    </form>
  </div>
  <span id="weather-line"><svg class="weather-icon"><path></path></svg></span>
  <span id="weather-text"></span>
  <p id="home-message" role="status"></p>`;

const CITIES = {
  paris: {
    name: "Paris",
    country: "France",
    latitude: 48.85,
    longitude: 2.35,
    timezone: "Europe/Paris",
    population: 2138551,
  },
  tokyo: {
    name: "Tokyo",
    country: "Japan",
    latitude: 35.69,
    longitude: 139.69,
    timezone: "Asia/Tokyo",
    population: 9733276,
  },
  sydney: {
    name: "Sydney",
    country: "Australia",
    latitude: -33.87,
    longitude: 151.21,
    timezone: "Australia/Sydney",
    population: 4627345,
  },
  bergen: {
    name: "Bergen",
    country: "Norway",
    country_code: "NO",
    latitude: 60.39,
    longitude: 5.32,
    timezone: "Europe/Oslo",
    population: 285911,
  },
};

// A fetch for the city search, BigDataCloud and the weather. slowNames holds the names whose answer
// waits until the test calls answer(name).
function makeFakeFetch(slowNames = []) {
  const waitingAnswers = {};
  const fakeFetch = vi.fn(async (address) => {
    const url = new URL(address);
    if (url.hostname === "geocoding-api.open-meteo.com") {
      const name = url.searchParams.get("name").toLowerCase();
      if (name === "offline") {
        throw new TypeError("Failed to fetch");
      }
      if (slowNames.includes(name)) {
        await new Promise((resolve) => {
          waitingAnswers[name] = resolve;
        });
      }
      const results = Object.hasOwn(CITIES, name) ? [CITIES[name]] : [];
      return { ok: true, json: async () => ({ results }) };
    }
    if (url.hostname === "api.bigdatacloud.net") {
      return {
        ok: true,
        json: async () => ({ city: "Bergen", countryName: "Norway", countryCode: "NO" }),
      };
    }
    if (url.hostname === "api.open-meteo.com") {
      return {
        ok: true,
        json: async () => ({ current: { temperature_2m: 10, weather_code: 0, wind_speed_10m: 5 } }),
      };
    }
    return { ok: false, status: 503, json: async () => ({}) };
  });
  fakeFetch.answer = (name) => waitingAnswers[name]();
  return fakeFetch;
}

// Loads the search on a fresh page. Returns the place the page shows (see place.js).
async function loadSearch(fakeFetch) {
  vi.stubGlobal("fetch", fakeFetch);
  vi.resetModules();
  document.body.innerHTML = PAGE_HTML;
  await import("../src/ui/city-search.js");
  return await import("../src/place/place.js");
}

const input = () => document.getElementById("city-input");

// Types a name in the search box, like a visitor.
function type(name) {
  input().value = name;
  input().dispatchEvent(new Event("input"));
}

function pressEnter() {
  document.getElementById("city-search").dispatchEvent(new Event("submit", { cancelable: true }));
}

afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  const { setTestValue } = await import("../src/core/test-values.js");
  setTestValue("city", null);
});

describe("Enter in the search", () => {
  it("shows the city for the text in the box now, not the list of an older text", async () => {
    const { place } = await loadSearch(makeFakeFetch());
    type("Paris");
    await vi.waitFor(() =>
      expect(document.querySelectorAll("#city-choices button").length).toBe(1),
    );
    // Enter right after typing, before the list for Tokyo comes.
    input().value = "Tokyo";
    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Tokyo, Japan"));
  });

  it("picks no city when the text changes while the list for Enter is on its way", async () => {
    const fakeFetch = makeFakeFetch(["tokyo"]);
    const { place } = await loadSearch(fakeFetch);
    const startName = place.name;
    type("Tokyo");
    pressEnter();
    // The visitor types on before the slow answer for Tokyo comes, and the list for Paris shows.
    type("Paris");
    await vi.waitFor(() =>
      expect(document.querySelectorAll("#city-choices button").length).toBe(1),
    );
    fakeFetch.answer("tokyo");
    // Lets the late answer for Tokyo arrive, and Enter go on.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(place.name).toBe(startName);
  });

  it("asks for more letters when the name is too short", async () => {
    await loadSearch(makeFakeFetch());
    type("P");
    pressEnter();
    expect(document.getElementById("city-message").textContent).toBe("Type at least 2 letters.");
  });
});

describe("Escape in the search", () => {
  it("closes the search also from a city in the list", async () => {
    await loadSearch(makeFakeFetch());
    document.getElementById("place").click();
    type("Paris");
    await vi.waitFor(() =>
      expect(document.querySelectorAll("#city-choices button").length).toBe(1),
    );
    const cityButton = document.querySelector("#city-choices button");
    cityButton.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(document.getElementById("city-search").hidden).toBe(true);
  });
});

describe("the arrow keys in the search", () => {
  // A screen reader follows aria-activedescendant on the text box to the marked city.
  it("tell a screen reader which city is marked, and Enter shows it", async () => {
    const { place } = await loadSearch(makeFakeFetch());
    document.getElementById("place").click();
    type("Paris");
    await vi.waitFor(() =>
      expect(document.querySelectorAll("#city-choices [role=option]").length).toBe(1),
    );
    expect(input().getAttribute("aria-expanded")).toBe("true");
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);

    input().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const option = document.querySelector("#city-choices [role=option]");
    expect(input().getAttribute("aria-activedescendant")).toBe(option.id);
    expect(option.getAttribute("aria-selected")).toBe("true");

    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Paris, France"));
    expect(input().getAttribute("aria-expanded")).toBe("false");
  });
});

describe("the list in the search", () => {
  it("closes when no city is found", async () => {
    await loadSearch(makeFakeFetch());
    type("Paris");
    await vi.waitFor(() => expect(input().getAttribute("aria-expanded")).toBe("true"));
    type("Zzzz");
    await vi.waitFor(() =>
      expect(document.getElementById("city-message").textContent).toBe(
        "No city found. Check the spelling.",
      ),
    );
    expect(input().getAttribute("aria-expanded")).toBe("false");
    expect(document.querySelectorAll("#city-choices [role=option]").length).toBe(0);
  });

  it("goes when a search fails, so nothing picks a city of the older text", async () => {
    await loadSearch(makeFakeFetch());
    type("Paris");
    await vi.waitFor(() =>
      expect(document.querySelectorAll("#city-choices [role=option]").length).toBe(1),
    );
    type("Offline");
    await vi.waitFor(() =>
      expect(document.getElementById("city-message").textContent).toMatch(/Could not search/),
    );
    expect(document.querySelectorAll("#city-choices [role=option]").length).toBe(0);
    expect(input().getAttribute("aria-expanded")).toBe("false");
  });

  // The page itself, not the test page: a screen reader needs these to hear the list.
  it("is a combobox with a listbox in index.html", () => {
    const page = new DOMParser().parseFromString(
      fs.readFileSync("index.html", "utf8"),
      "text/html",
    );
    const box = page.getElementById("city-input");
    expect(box.getAttribute("role")).toBe("combobox");
    expect(box.getAttribute("aria-controls")).toBe("city-choices");
    expect(page.getElementById("city-choices").getAttribute("role")).toBe("listbox");
    expect(page.getElementById("city-message").getAttribute("role")).toBe("status");
  });
});

// Open-Meteo takes the cities from GeoNames, and the license of both asks for a credit on the page.
describe("the credits", () => {
  it("name both sources of the city search", () => {
    const page = new DOMParser().parseFromString(
      fs.readFileSync("index.html", "utf8"),
      "text/html",
    );
    const lines = [...page.querySelectorAll("#about-credits li")];
    const line = lines.find((one) => one.textContent.includes("city search"));
    const links = [...line.querySelectorAll("a")].map((link) => link.href);
    expect(links).toEqual(["https://open-meteo.com/", "https://www.geonames.org/"]);
  });
});

describe("a ?city= link", () => {
  it("does not replace a city the visitor picked while the link's answer was on its way", async () => {
    const { setTestValue } = await import("../src/core/test-values.js");
    setTestValue("city", "Tokyo");
    const fakeFetch = makeFakeFetch(["tokyo"]);
    const { place } = await loadSearch(fakeFetch);
    type("Sydney");
    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Sydney, Australia"));

    fakeFetch.answer("tokyo");
    // Lets the late answer for Tokyo arrive.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(place.name).toBe("Sydney, Australia");
  });

  it("does not replace the own place after Go to my location, and leaves the address", async () => {
    localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}');
    const { getTestValue, setTestValue } = await import("../src/core/test-values.js");
    setTestValue("city", "Sydney");
    const fakeFetch = makeFakeFetch(["sydney"]);
    const { askForRealLocation, place } = await loadSearch(fakeFetch);
    askForRealLocation();
    const { showHome } = await import("../src/ui/city-search.js");
    showHome();
    expect(getTestValue("city")).toBe(null);

    fakeFetch.answer("sydney");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(place.latitude).toBe(60.39);
    expect(place.isSearchedCity).toBe(false);
  });

  it("says in the search that the city is not there, with its name ready to change", async () => {
    const { setTestValue } = await import("../src/core/test-values.js");
    setTestValue("city", "Atlantis");
    const { place } = await loadSearch(makeFakeFetch());
    const startName = place.name;
    const message = document.getElementById("city-message");
    await vi.waitFor(() => expect(message.textContent).toMatch(/No city found/));
    expect(document.getElementById("city-search").hidden).toBe(false);
    expect(input().value).toBe("Atlantis");
    expect(place.name).toBe(startName);
  });

  describe("with no answer", () => {
    afterEach(() => vi.useRealTimers());

    async function openLinkOffline() {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      const { setTestValue } = await import("../src/core/test-values.js");
      setTestValue("city", "Tokyo");
      const fakeFetch = makeFakeFetch();
      fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      const { place } = await loadSearch(fakeFetch);
      return { fakeFetch, place };
    }

    it("asks once more", async () => {
      const { place } = await openLinkOffline();
      await vi.advanceTimersByTimeAsync(5000);
      expect(place.name).toBe("Tokyo, Japan");
      expect(document.getElementById("city-search").hidden).toBe(true);
    });

    it("says so after the second try, and Enter tries again", async () => {
      const { fakeFetch, place } = await openLinkOffline();
      fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      await vi.advanceTimersByTimeAsync(5000);
      expect(document.getElementById("city-message").textContent).toMatch(/Could not search/);
      expect(fakeFetch).toHaveBeenCalledTimes(2);
      pressEnter();
      await vi.advanceTimersByTimeAsync(100);
      expect(place.name).toBe("Tokyo, Japan");
    });
  });

  describe("that waits for its answer", () => {
    const getLine = () => document.getElementById("home-message").textContent;

    beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
    afterEach(() => vi.useRealTimers());

    async function openSlowLink(name) {
      const { setTestValue } = await import("../src/core/test-values.js");
      setTestValue("city", name);
      const fakeFetch = makeFakeFetch([name.toLowerCase()]);
      const { place } = await loadSearch(fakeFetch);
      return { fakeFetch, place };
    }

    it("says which city it looks for, until the answer comes", async () => {
      const { fakeFetch, place } = await openSlowLink("Tokyo");
      expect(getLine()).toBe("");
      await vi.advanceTimersByTimeAsync(1500);
      expect(getLine()).toBe("Looking for Tokyo...");
      await vi.advanceTimersByTimeAsync(17000);
      expect(getLine()).toBe("Looking for Tokyo...");
      fakeFetch.answer("tokyo");
      await vi.advanceTimersByTimeAsync(10);
      expect(place.name).toBe("Tokyo, Japan");
      expect(getLine()).toBe("");
    });

    it("says nothing for an answer that comes soon", async () => {
      const { fakeFetch } = await openSlowLink("Tokyo");
      await vi.advanceTimersByTimeAsync(400);
      fakeFetch.answer("tokyo");
      await vi.advanceTimersByTimeAsync(3000);
      expect(getLine()).toBe("");
    });

    it("stops saying it when the search says that nothing was found", async () => {
      const { fakeFetch } = await openSlowLink("Atlantis");
      await vi.advanceTimersByTimeAsync(1500);
      expect(getLine()).toBe("Looking for Atlantis...");
      fakeFetch.answer("atlantis");
      await vi.advanceTimersByTimeAsync(10);
      expect(getLine()).toBe("");
      expect(document.getElementById("city-message").textContent).toMatch(/No city found/);
    });

    it("stops saying it when the visitor goes to another city", async () => {
      const { place } = await openSlowLink("Tokyo");
      await vi.advanceTimersByTimeAsync(1500);
      const { pickCity } = await import("../src/ui/city-search.js");
      pickCity(CITIES.sydney);
      expect(place.name).toBe("Sydney, Australia");
      expect(getLine()).toBe("");
    });

    it("shows a name from the link as text, never as HTML", async () => {
      const name = "<img src=x onerror=alert(1)>";
      await openSlowLink(name);
      await vi.advanceTimersByTimeAsync(1500);
      expect(getLine()).toBe(`Looking for ${name}...`);
      expect(document.getElementById("home-message").children.length).toBe(0);
    });
  });

  it("sends at most 100 letters of a long name", async () => {
    const { setTestValue } = await import("../src/core/test-values.js");
    setTestValue("city", "a".repeat(5000));
    const fakeFetch = makeFakeFetch();
    await loadSearch(fakeFetch);
    await vi.waitFor(() => expect(fakeFetch).toHaveBeenCalled());
    const sentName = new URL(fakeFetch.mock.calls[0][0]).searchParams.get("name");
    expect(sentName.length).toBe(100);
  });
});

describe("a ?city= link with an hour, whose answer comes late", () => {
  // It is 12:00 in Oslo and 20:00 in Tokyo.
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T11:00:00Z") }));

  afterEach(() => {
    vi.useRealTimers();
    history.replaceState(null, "", "/");
  });

  // Opens the link like the page does (see world/frame-loop.js). visit(time): what the visitor does before the answer. Gives the
  // time that shows after it, in the city.
  async function openSlowLink(address, visit = () => {}) {
    history.replaceState(null, "", address);
    const fakeFetch = makeFakeFetch(["tokyo"]);
    const { place } = await loadSearch(fakeFetch);
    const time = await import("../src/core/time.js");
    time.setShownTimeZone("Europe/Oslo");
    time.startAtTestHour();
    await visit(time);
    fakeFetch.answer("tokyo");
    await new Promise((resolve) => setTimeout(resolve, 50));
    const shown = time.toShownTime(time.getPageTime());
    return { place, hour: time.getCurrentHour(time.getPageTime()), day: shown.getDate(), shown };
  }

  it("shows that hour of the city", async () => {
    const { place, hour, day } = await openSlowLink("/?city=Tokyo&hour=9");
    expect(place.name).toBe("Tokyo, Japan");
    expect([day, hour]).toEqual([23, 9]);
  });

  it("keeps the hour that the visitor picked in the meantime", async () => {
    const pickNight = (time) => time.jumpToHour(1);
    for (const address of ["/?city=Tokyo&hour=9", "/?city=Tokyo"]) {
      const { place, hour, day } = await openSlowLink(address, pickNight);
      expect(place.name).toBe("Tokyo, Japan");
      expect([day, hour]).toEqual([23, 1]);
    }
  });

  it("shows the hour of now there when the visitor went back to now", async () => {
    const { hour } = await openSlowLink("/?city=Tokyo&hour=9", (time) => time.resetPageTime());
    expect(hour).toBe(20);
  });

  it("keeps the date of a season", async () => {
    const goToSummer = (time) => time.setPageTime(time.getShownDate(2026, 6, 15, 9));
    const { hour, shown } = await openSlowLink("/?city=Tokyo&hour=9&season=summer", goToSummer);
    expect([shown.getMonth(), shown.getDate(), hour]).toEqual([6, 15, 9]);
  });

  it("leaves a visitor alone who types in the search", async () => {
    const { place, hour } = await openSlowLink("/?city=Tokyo&hour=9", () => {
      document.getElementById("place").click();
      input().value = "Syd";
    });
    expect(place.isSearchedCity).toBe(false);
    expect(hour).toBe(9);
    expect(document.getElementById("city-search").hidden).toBe(false);
    expect(input().value).toBe("Syd");
  });

  it("shows that hour also when Enter in the search finds the city that the link did not", async () => {
    history.replaceState(null, "", "/?city=Sydny&hour=9");
    const { place } = await loadSearch(makeFakeFetch());
    const time = await import("../src/core/time.js");
    time.startAtTestHour();
    await vi.waitFor(() =>
      expect(document.getElementById("city-message").textContent).toMatch(/No city found/),
    );
    type("Sydney");
    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Sydney, Australia"));
    expect(time.getCurrentHour(time.getPageTime())).toBe(9);
  });
});

describe("a searched city", () => {
  it("starts at now: a picked hour, season, weather and speed go", async () => {
    const { place } = await loadSearch(makeFakeFetch());
    const time = await import("../src/core/time.js");
    const { getTestValue, setTestValue } = await import("../src/core/test-values.js");
    time.setPageTime(new Date("2026-01-15T22:00:00Z"));
    time.setPageSpeed(600);
    setTestValue("season", "winter");
    setTestValue("weather", "snow");
    type("Tokyo");
    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Tokyo, Japan"));
    expect(time.isRealTime()).toBe(true);
    expect([getTestValue("season"), getTestValue("weather")]).toEqual([null, null]);
  });
});

describe("the search box", () => {
  it("takes at most 100 letters", async () => {
    await loadSearch(makeFakeFetch());
    expect(input().maxLength).toBe(100);
  });
});

describe("the way home", () => {
  afterEach(() => {
    delete navigator.geolocation;
  });

  it("goes to the real place when the browser gave the location while a searched city showed", async () => {
    // The browser gives the location only when the test lets it.
    let giveLocation = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onLocation) => {
          giveLocation = () => onLocation({ coords: { latitude: 60.39, longitude: 5.32 } });
        },
      },
    });
    const { askBrowserForLocation, place } = await loadSearch(makeFakeFetch());
    askBrowserForLocation();
    type("Tokyo");
    pressEnter();
    await vi.waitFor(() => expect(place.name).toBe("Tokyo, Japan"));

    giveLocation();
    expect(place.name).toBe("Tokyo, Japan");
    const { showHome } = await import("../src/ui/city-search.js");
    showHome();
    expect(place.latitude).toBe(60.39);
    await vi.waitFor(() => expect(place.name).toBe("Bergen, Norway"));
  });
});
