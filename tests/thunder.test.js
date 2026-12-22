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

// More than 3 flashes in a second can hurt (WCAG 2.2, 2.3.1).
describe("getStrike", () => {
  it("never flashes more than 3 times in a second", () => {
    const starts = [];
    let before = 0;
    for (let time = 0; time < 600; time += 0.01) {
      const { fade } = getStrike(time);
      if (fade > before + 0.05) {
        starts.push(time);
      }
      before = fade;
    }
    expect(starts.length).toBeGreaterThan(60);
    for (let i = 3; i < starts.length; i++) {
      expect(starts[i] - starts[i - 3]).toBeGreaterThan(1);
    }
  });
});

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
