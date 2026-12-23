// @vitest-environment jsdom
// The painted globe when the graphics card does not play along.

import { afterEach, describe, expect, it, vi } from "vitest";
import { isPaintedGlobeReady } from "../src/world/globe/painted-globe.js";
import { openCanvas } from "../src/painted/engine/graphics.js";

vi.mock("../src/painted/painted-pictures.js", () => ({
  getShownQuality: () => "fine",
  hasGraphicsCard: () => true,
}));
vi.mock("../src/painted/engine/graphics.js", async (importOriginal) => ({
  ...(await importOriginal()),
  openCanvas: vi.fn(() => {
    throw new Error("no context");
  }),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the painted globe", () => {
  it("leaves no canvas on the page when the graphics card gives it no context", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    for (let tries = 1; tries <= 3; tries += 1) {
      expect(isPaintedGlobeReady()).toBe(false);
      expect(openCanvas).toHaveBeenCalledTimes(tries);
      await vi.waitFor(() => expect(console.warn).toHaveBeenCalledTimes(tries));
      await Promise.resolve();
      vi.setSystemTime(Date.now() + 60 * 1000);
    }
    expect(document.querySelectorAll(".globe-view")).toHaveLength(0);
  });
});
