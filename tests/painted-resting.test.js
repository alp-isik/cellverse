// @vitest-environment jsdom
// Who rests in the painted views, and that nobody of them shows.

import { afterEach, describe, expect, it } from "vitest";
import { setTestValue } from "../src/core/test-values.js";
import list from "../src/painted/views/steppe/fine/sprites.json";
import { makeLife } from "../src/painted/views/steppe/life.js";
import thamesList from "../src/painted/views/thames/fine/sprites.json";
import { makeLife as makeThames } from "../src/painted/views/thames/life.js";
import { makeShows } from "../src/painted/resting.js";
import { getSharedPictures } from "../src/painted/whole/art.js";
import { getNames, watchLife } from "./watch-life.js";

const VIEWS = import.meta.glob("../src/painted/views/*/view.js", { eager: true });
const LIVES = import.meta.glob("../src/painted/views/*/life.js", { eager: true });
const LISTS = import.meta.glob("../src/painted/views/*/fine/sprites.json", { eager: true });
const getView = (id) => VIEWS[`../src/painted/views/${id}/view.js`][id];
const getSharedNames = (id) => Object.keys(getSharedPictures(getView(id)));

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

describe("the art of who rests", () => {
  afterEach(() => setTestValue("life", null));

  it("does not load, and the furniture of the hills and the gulls do", () => {
    for (const id of ["steppe", "desert", "forest", "rice", "valley"]) {
      expect(getSharedNames(id), id).toEqual([]);
    }
    expect(getSharedNames("hills")).toEqual(["uThings"]);
    expect(getSharedNames("beach")).toEqual(["uBirds"]);
    expect(getSharedNames("harbour")).toEqual(["uBirds"]);
  });

  it("loads with ?life=all", () => {
    setTestValue("life", "all");
    expect(getSharedNames("beach")).toEqual(["uPeople", "uThings", "uBirds"]);
    expect(getSharedNames("desert")).toEqual(["uFigures"]);
  });

  it.each(["beach", "harbour", "steppe", "desert", "forest", "rice", "valley"])(
    "is not asked for in the %s, all day and all year",
    (id) => {
      const view = {
        makeLife: LIVES[`../src/painted/views/${id}/life.js`].makeLife,
        list: LISTS[`../src/painted/views/${id}/fine/sprites.json`].default,
        art: { puppetList: undefined, walkerList: undefined },
      };
      const watch = (at) =>
        watchLife(view, {
          clock: 0,
          minutes: 24 * 60,
          step: 900,
          season: { at },
          yearMonth: at * 3,
          openSea: 1,
          place: { latitude: 38, longitude: 32 },
          shows: makeShows(id, false),
        });
      // Without its list, whoever is drawn stops the page.
      for (const at of [0, 0.6, 1, 1.6]) {
        expect(() => watch(at)).not.toThrow();
      }
    },
  );
});
