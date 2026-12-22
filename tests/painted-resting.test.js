// Who rests in the painted views, and that nobody of them shows.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/steppe/fine/sprites.json";
import { makeLife } from "../src/painted/views/steppe/life.js";
import thamesList from "../src/painted/views/thames/fine/sprites.json";
import { makeLife as makeThames } from "../src/painted/views/thames/life.js";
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

  it("leaves the bridge in London empty, and the river has its boats", () => {
    const london = { makeLife: makeThames, list: thamesList };
    const names = getNames(
      watchLife(london, {
        clock: 11,
        minutes: 60,
        step: 2,
        season: { at: 0.6 },
        moonPhase: 0,
        shows: makeShows("thames", false),
      }),
    );
    for (const name of ["busLeft", "busRight", "taxiLeft", "car", "van"]) {
      expect(names).not.toContain(name);
    }
    expect(names).toContain("riverBus");
  });

  it("comes back with ?life=all", () => {
    expect(makeShows("beach", false)("people")).toBe(false);
    expect(makeShows("beach", true)("people")).toBe(true);
    expect(makeShows("beach", false)("gulls")).toBe(true);
  });
});
