// The icons and the words of the weather: every kind that the app can show has both, and the menu says the same words.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

document.body.innerHTML =
  '<canvas id="background"></canvas><svg class="weather-icon"><path></path></svg>';

const { WEATHER_LOOKS } = await import("../src/world/weather/weather.js");
const { WEATHER_WORDS } = await import("../src/ui/weather-line.js");
const { WEATHER_ICONS, getWeatherIconName, showWeatherIcon } =
  await import("../src/ui/weather-icon.js");

const KINDS = Object.keys(WEATHER_LOOKS);

describe("the weather icons", () => {
  it.each(KINDS)("have one for %s, by day and at night", (kind) => {
    for (const isNight of [false, true]) {
      expect(WEATHER_ICONS[getWeatherIconName(kind, isNight)]).toMatch(/^M/);
    }
    expect(WEATHER_WORDS[kind]).toMatch(/^[A-Z][a-z ]+$/);
  });

  it("look different for every word", () => {
    expect(new Set(Object.values(WEATHER_WORDS)).size).toBe(KINDS.length);
    expect(new Set(KINDS.map((kind) => getWeatherIconName(kind, false))).size).toBe(KINDS.length);
    expect(new Set(Object.values(WEATHER_ICONS)).size).toBe(Object.keys(WEATHER_ICONS).length);
  });

  it("show the sun by day and the moon at night", () => {
    const svg = document.querySelector("svg");
    showWeatherIcon(svg, "clear", false);
    const sun = svg.firstElementChild.getAttribute("d");
    showWeatherIcon(svg, "clear", true);
    const moon = svg.firstElementChild.getAttribute("d");
    expect(sun).toBe(WEATHER_ICONS.sun);
    expect(moon).toBe(WEATHER_ICONS.moon);
  });
});

describe("the words of the weather", () => {
  it("are the ones people say", () => {
    expect(WEATHER_WORDS.overcast).toBe("Cloudy");
    expect(WEATHER_WORDS.cloudy).toBe("Partly cloudy");
  });

  it("are the same on the buttons of the menu, where a storm is short", () => {
    const html = readFileSync("index.html", "utf8");
    for (const kind of KINDS) {
      // The text after the icon of the button.
      const [, text] = html.match(new RegExp(`data-weather="${kind}".*?</svg>([^<]*)<`, "s"));
      expect(text.trim().replace(/\s+/g, " ")).toBe(
        kind === "storm" ? "Storm" : WEATHER_WORDS[kind],
      );
    }
  });
});
