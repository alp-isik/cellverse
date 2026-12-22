// Who rests in the painted views, and that nobody of them shows.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/steppe/fine/sprites.json";
import { makeLife } from "../src/painted/views/steppe/life.js";
import { makeShows } from "../src/painted/resting.js";
import { getNames, watchLife } from "./watch-life.js";

describe("who rests", () => {
  it("does not show, and the others do", () => {
    const names = getNames(
      watchLife(
        { makeLife, list },
        {
          clock: 10,
          minutes: 120,
          step: 5,
          place: { latitude: 37.9, longitude: 32.5 },
          yearMonth: 4.4,
          season: { at: 0.6, dry: 0.05 },
          shows: makeShows("steppe", false),
        },
      ),
    );
    for (const name of [
      "village shepherd",
      "village woman",
      "steppe rider",
      "stork",
      "squirrel",
      "sheep",
    ]) {
      expect(names).not.toContain(name);
    }
    expect(names).toContain("locomotive");
  });

  it("comes back with ?life=all", () => {
    expect(makeShows("beach", false)("people")).toBe(false);
    expect(makeShows("beach", true)("people")).toBe(true);
    expect(makeShows("beach", false)("gulls")).toBe(true);
  });
});
