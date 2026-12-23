// @vitest-environment jsdom
// The menu closes by itself when nobody uses it, and not under somebody who reads in it.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  vi.useFakeTimers();
  document.body.className = "";
  document.body.innerHTML = PAGE_HTML;
  await import("../src/ui/menu/menu.js");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const isMenuOpen = () => !document.getElementById("menu").hidden;
const waitSeconds = (seconds) => vi.advanceTimersByTime(seconds * 1000);

// Opens the menu with a finger: no mouse stays over it, and no keyboard is in it.
function tap(selector) {
  const event = new MouseEvent("pointerdown", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: "touch" });
  document.querySelector(selector).dispatchEvent(event);
  document.querySelector(selector).click();
  document.activeElement.blur();
}

describe("the open menu", () => {
  it("closes after 15 seconds with no touch", () => {
    tap("#menu-button");
    waitSeconds(14);
    expect(isMenuOpen()).toBe(true);
    waitSeconds(2);
    expect(isMenuOpen()).toBe(false);
  });

  it.each([
    ["More", ["#menu-more"]],
    ["About", ["#menu-more", "#about-button"]],
  ])("stays for somebody who reads in %s, and goes 3 minutes later", (_name, buttons) => {
    tap("#menu-button");
    buttons.forEach(tap);
    waitSeconds(170);
    expect(isMenuOpen()).toBe(true);
    waitSeconds(15);
    expect(isMenuOpen()).toBe(false);
    waitSeconds(1);
    expect(document.body.classList.contains("resting")).toBe(true);
  });

  // After its start, a scroll with a finger sends no more pointer events.
  it("stays while a finger scrolls in it", () => {
    tap("#menu-button");
    for (let i = 0; i < 10; i++) {
      waitSeconds(5);
      document.getElementById("scene-strip").dispatchEvent(new Event("touchmove"));
    }
    expect(isMenuOpen()).toBe(true);
  });
});

describe("the open search", () => {
  it("keeps the round buttons and the mouse arrow for 3 minutes", () => {
    document.getElementById("city-search").hidden = false;
    waitSeconds(170);
    expect(document.body.classList.contains("resting")).toBe(false);
    waitSeconds(15);
    expect(document.body.classList.contains("resting")).toBe(true);
  });
});
