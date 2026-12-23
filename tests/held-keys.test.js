// @vitest-environment jsdom
// The keys of the page while a finger stays on them: the browser sends such a key again and again.

import fs from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../src/painted/sound.js", () => {
  let isOn = false;
  return { isSoundOn: () => isOn, setSoundOn: (value) => (isOn = value), playSound: () => {} };
});

let time;
let globe;

beforeAll(async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  // An address with a value, so the page does not open on the globe.
  history.replaceState(null, "", "/?hour=12");
  document.body.innerHTML = fs
    .readFileSync("index.html", "utf8")
    .match(/<body>([\s\S]*)<\/body>/)[1];
  await import("../src/ui/menu/menu.js");
  time = await import("../src/core/time.js");
  globe = await import("../src/world/globe/globe.js");
});

afterAll(() => vi.unstubAllGlobals());

function sendKey(key, { target = document.body, repeat = false } = {}) {
  const event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function hold(key) {
  sendKey(key);
  return [1, 2, 3].map(() => sendKey(key, { repeat: true }));
}

const isPressed = (id) => document.getElementById(id).getAttribute("aria-pressed") === "true";

describe("a key that stays down", () => {
  it("switches the menu, the sound, the globe, the pause and the tour only once", async () => {
    const { isTourMode } = await import("../src/world/camera.js");
    const switches = [
      ["h", () => !document.getElementById("menu").hidden],
      ["a", () => isPressed("sound-button")],
      [" ", () => time.getPageSpeed() === 0],
      ["t", () => isTourMode()],
      ["g", () => globe.isGlobeChosen()],
    ];
    for (const [key, isOn] of switches) {
      expect(isOn(), `${key} before`).toBe(false);
      hold(key);
      expect(isOn(), `${key} after`).toBe(true);
    }
  });

  it("does not scroll the page with Space", () => {
    expect(hold(" ").every((event) => event.defaultPrevented)).toBe(true);
  });

  it("goes on through the hours", () => {
    time.jumpToHour(6);
    hold("ArrowRight");
    expect(Math.floor(time.getCurrentHour(time.getPageTime()))).toBe(10);
  });

  // The browser clicks a button again for each Enter that it sends.
  it("presses a button only once with Enter", () => {
    const target = document.getElementById("globe-button");
    expect(sendKey("Enter", { target }).defaultPrevented).toBe(false);
    expect(sendKey("Enter", { target, repeat: true }).defaultPrevented).toBe(true);
  });
});
