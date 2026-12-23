// The loading of a painting when the browser takes the graphics card away.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasPaintedFailed,
  isPaintedReady,
  isPaintedThere,
} from "../src/painted/painted-pictures.js";
import { makeWholeScene } from "../src/painted/whole/scene.js";

vi.mock("../src/painted/whole/scene.js", () => ({ makeWholeScene: vi.fn() }));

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
});
