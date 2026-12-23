// @vitest-environment jsdom
// The loading of a painting when the browser takes the graphics card away.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasPaintedFailed,
  isPaintedReady,
  isPaintedThere,
} from "../src/painted/painted-pictures.js";
import { makeWholeScene } from "../src/painted/whole/scene.js";

vi.mock("../src/painted/whole/scene.js", () => ({ makeWholeScene: vi.fn() }));
// The code of the lake park, which does not load without a network. It fails later than the art.
vi.mock("../src/painted/engine/scene.js", async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
  throw new TypeError("Failed to fetch dynamically imported module");
});

const VIEW = { id: "test", isWhole: true };

// A painting on a canvas of its own. isLost: the graphics card went away while the art was on its way.
function makeScene(isLost) {
  const canvas = document.createElement("canvas");
  canvas.getContext = () => ({ isContextLost: () => isLost });
  return { canvas, free: vi.fn() };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("a painting", () => {
  it("does not show on a graphics card that is gone, and comes with the next try", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const lost = makeScene(true);
    makeWholeScene.mockResolvedValueOnce(lost);
    expect(isPaintedReady(VIEW)).toBe(false);
    await vi.waitFor(() => expect(hasPaintedFailed(VIEW)).toBe(true));
    expect(lost.canvas.isConnected).toBe(false);
    expect(lost.free).toHaveBeenCalledTimes(1);

    const next = makeScene(false);
    makeWholeScene.mockResolvedValueOnce(next);
    vi.setSystemTime(Date.now() + 5000);
    expect(isPaintedReady(VIEW)).toBe(false);
    await vi.waitFor(() => expect(isPaintedThere(VIEW)).toBe(true));
    expect(next.canvas.isConnected).toBe(true);
  });

  it("with no network fails with one warning, and no error that nobody catches", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const uncaught = vi.fn();
    process.on("unhandledRejection", uncaught);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const view = { id: "pieces", getArt: () => ({ picture: "art.webp", list: "art.json" }) };
    isPaintedReady(view);
    await vi.waitFor(() => expect(hasPaintedFailed(view)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 500));
    process.off("unhandledRejection", uncaught);
    expect(uncaught).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
