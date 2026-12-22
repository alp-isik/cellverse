// The lightning flash: the whole scene flashes white at each strike, but not for a visitor who asked
// the system for less motion (prefers-reduced-motion), as a flash over the whole screen can hurt.

import { afterEach, describe, expect, it, vi } from "vitest";
import { ctx } from "../src/world/drawing/canvas.js";
import { drawLightningFlash, getStrike } from "../src/world/weather/thunder.js";

// Right after the last strike of the first minute.
const AT_A_STRIKE = getStrike(60).time + 0.05;

function askForLessMotion(isAsked) {
  vi.stubGlobal("matchMedia", (query) => ({
    matches: isAsked && query.includes("prefers-reduced-motion"),
  }));
}

describe("drawLightningFlash", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete ctx.fillRect;
  });

  it("flashes the whole scene at a strike", () => {
    askForLessMotion(false);
    // The test canvas does nothing (see tests/setup.js), so a mock takes the place of its fillRect.
    const fill = vi.fn();
    ctx.fillRect = fill;
    drawLightningFlash(AT_A_STRIKE);
    expect(fill).toHaveBeenCalled();
  });

  it("does not flash for a visitor who asked for less motion", () => {
    askForLessMotion(true);
    // The test canvas does nothing (see tests/setup.js), so a mock takes the place of its fillRect.
    const fill = vi.fn();
    ctx.fillRect = fill;
    drawLightningFlash(AT_A_STRIKE);
    expect(fill).not.toHaveBeenCalled();
  });
});
