// @vitest-environment jsdom
// The cities on the globe: which ones are there, and what a click with the keyboard or the mouse does with the focus.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { START_CITIES } from "../src/place/start-city.js";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

let place;

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  document.body.innerHTML = PAGE_HTML;
  history.replaceState(null, "", "/?globe");
  await import("../src/ui/globe-city-buttons.js");
  ({ place } = await import("../src/place/place.js"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

function click(name, detail) {
  const buttons = [...document.querySelectorAll(".globe-city")];
  // No frame has given the cities their places here, so no other one is near the mouse.
  buttons.forEach((one) => (one.hidden = true));
  const button = buttons.find((one) => one.textContent.includes(name));
  button.focus();
  // The browser gives a click with Enter no detail, and one with the mouse 1.
  button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
}

describe("the cities on the globe", () => {
  it("are the ones with paintings of their own, and no other", () => {
    const names = [...document.querySelectorAll(".globe-city-name")].map(
      (name) => name.textContent,
    );
    expect(names).toEqual(START_CITIES.map(({ name }) => name));
  });
});

describe("a city on the globe", () => {
  it("gives the focus to the place name after Enter, because it goes with the globe", () => {
    click("Tokyo", 0);
    expect(place.name).toBe("Tokyo, Japan");
    expect(document.activeElement).toBe(document.getElementById("place"));
  });

  it("does not after a click of the mouse", () => {
    click("Tokyo", 1);
    expect(place.name).toBe("Tokyo, Japan");
    expect(document.activeElement).not.toBe(document.getElementById("place"));
  });
});
