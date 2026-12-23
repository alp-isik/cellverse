// The cities on the globe: what a click with the keyboard or the mouse does with the focus.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

describe("a city on the globe", () => {
  it("gives the focus to the place name after Enter, because it goes with the globe", () => {
    click("Cairo", 0);
    expect(place.name).toBe("Cairo, Egypt");
    expect(document.activeElement).toBe(document.getElementById("place"));
  });

  it("does not after a click of the mouse", () => {
    click("Cairo", 1);
    expect(place.name).toBe("Cairo, Egypt");
    expect(document.activeElement).not.toBe(document.getElementById("place"));
  });
});
