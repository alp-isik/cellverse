// What a visitor picks in the menu, and what is left of it after the page loads again.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  document.body.innerHTML = PAGE_HTML;
});

afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

const pick = (selector) => document.querySelector(selector).click();
const isLit = (selector) =>
  document.querySelector(selector).getAttribute("aria-pressed") === "true";

// The hour is not in the address either: a summer day beside the clock of now would be left.
describe("a pick in the menu", () => {
  it("is not in the address, so the page shows now after a reload", async () => {
    await import("../src/ui/menu/menu.js");
    const address = window.location.href;
    pick('[data-season="summer"]');
    pick('[data-weather="storm"]');
    pick('[data-tour="slow"]');
    expect(isLit('[data-weather="storm"]')).toBe(true);
    expect(isLit('[data-tour="slow"]')).toBe(true);
    expect(window.location.href).toBe(address);
  });

  // The weather of now under a day in July is not a live picture.
  it("calls the real weather Now, like the hour, so the word is true in another season", async () => {
    await import("../src/ui/menu/menu.js");
    pick("#menu-button");
    pick('[data-season="summer"]');
    const lit = document.querySelector('#weather-row [aria-pressed="true"]');
    expect(lit.textContent.trim()).toBe("Now");
  });

  it("takes the place of a value in the address, and Back to now takes both away", async () => {
    history.replaceState(null, "", "/?season=winter&weather=fog&camera=drift");
    const { getTestValue } = await import("../src/core/test-values.js");
    await import("../src/ui/menu/menu.js");
    pick('[data-season="summer"]');
    expect(getTestValue("season")).toBe("summer");
    expect(window.location.search).toBe("?weather=fog&camera=drift");
    pick("#menu-now");
    expect(getTestValue("season")).toBe(null);
    expect(getTestValue("weather")).toBe(null);
    expect(window.location.search).toBe("?camera=drift");
  });
});
