// The time row of the menu: which button is lit.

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
  vi.useRealTimers();
});

describe("Now", () => {
  // It is 07:27 in Oslo, in winter.
  it("is lit at the hour of now, also on a date with the other clock time", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T06:27:00Z") });
    const time = await import("../src/core/time.js");
    const { showTimeRow } = await import("../src/ui/menu/time-row.js");
    time.setShownTimeZone("Europe/Oslo");
    const readLit = () => document.querySelector("[data-jump][aria-pressed=true]").dataset.jump;
    for (const month of [0, 3, 6, 9]) {
      time.setPageTime(time.getShownDate(2026, month, 15, 7.45));
      showTimeRow();
      expect(readLit(), `month ${month + 1}`).toBe("now");
    }
    time.setPageTime(time.getShownDate(2026, 6, 15, 8.45));
    showTimeRow();
    expect(readLit()).toBe("day");
  });
});
