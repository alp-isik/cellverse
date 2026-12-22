// Who lives at the painted coast of the tundra, near which pole and at which time of the year. It follows from the clock
// alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/tundra/fine/sprites.json";
import { getHome, getLand } from "../src/painted/views/tundra/lands.js";
import { makeLife } from "../src/painted/views/tundra/life.js";
import { getNames, watchLife } from "./watch-life.js";

const NUUK = { latitude: 64.18, longitude: -51.72 };
const ILULISSAT = { latitude: 69.22, longitude: -51.1 };
const LONGYEARBYEN = { latitude: 78.22, longitude: 15.64 };
const UTQIAGVIK = { latitude: 71.29, longitude: -156.79 };
const IQALUIT = { latitude: 63.75, longitude: -68.51 };
const CASEY = { latitude: -66.28, longitude: 110.53 };
const VOSTOK = { latitude: -78.46, longitude: 106.84 };
// yearMonth: months since 1 January in the north, and since 1 July in the south.
const SUMMER = { yearMonth: 6.3, season: { at: 1 } };
const WINTER = { yearMonth: 1.5, season: { at: 2, snowfall: 1, frost: 1 } };

// All that shows in some minutes from an hour on, over some days (see watch-life.js).
function watch({ clock = 9, minutes = 120, step = 4, place = NUUK, waterKind = "sea", ...more }) {
  return watchLife(
    { makeLife, list },
    { clock, minutes, step, dusk: 21, place, waterKind, ...more },
  );
}

const NORTHERN =
  /^(bear|reindeer|muskOx|whiteFox|brownFox|walrus|tern|snowGoose|beluga|woman|fisher|boy|sled|snowmobile|settlement|motorBoat)/;
const SOUTHERN = /^(adelie|emperor|skua|orca|scientist|balloon|snowVehicle|station|iceCoast)/;

describe("the coast of the tundra", () => {
  it("knows its lands", () => {
    expect(getLand(NUUK)).toBe("greenland");
    expect(getLand({ latitude: 77.47, longitude: -69.23 })).toBe("greenland");
    expect(getLand(LONGYEARBYEN)).toBe("svalbard");
    expect(getLand(IQALUIT)).toBe("baffin");
    expect(getLand({ latitude: 72.7, longitude: -77.96 })).toBe("baffin");
    expect(getLand(UTQIAGVIK)).toBe("lowland");
    expect(getLand({ latitude: 62.81, longitude: -92.09 })).toBe("lowland");
    expect(getLand({ latitude: 69.35, longitude: 88.2 }, "none")).toBe("inland");
    expect(getLand(CASEY)).toBe("antarctica");
    expect(getLand(VOSTOK, "none")).toBe("iceCap");
    // The land files have the sea at the pole itself.
    expect(getLand({ latitude: -90, longitude: 0 }, "sea")).toBe("iceCap");
  });

  it("never mixes the animals and the people of the 2 poles", () => {
    // Everybody stays for longer than 5 seconds.
    const long = { days: 2, step: 5 };
    for (const when of [SUMMER, WINTER]) {
      for (const place of [NUUK, LONGYEARBYEN, UTQIAGVIK, IQALUIT]) {
        for (const name of getNames(watch({ place, ...when, ...long }))) {
          expect(name).not.toMatch(SOUTHERN);
        }
      }
      for (const name of getNames(watch({ place: CASEY, ...when, ...long }))) {
        expect(name).not.toMatch(NORTHERN);
      }
    }
  });

  it("has bears only where they live, and only on firm ice", () => {
    const hasBear = (place, when) =>
      [...getNames(watch({ place, ...when, days: 2 }))].some((name) => name.startsWith("bear"));
    expect(hasBear(UTQIAGVIK, WINTER)).toBe(true);
    expect(hasBear(IQALUIT, WINTER)).toBe(true);
    expect(hasBear(UTQIAGVIK, SUMMER)).toBe(false);
    expect(hasBear(NUUK, WINTER)).toBe(false);
  });

  it("has sled dogs in Greenland only north of the Arctic Circle and in the east", () => {
    expect(getHome({ place: ILULISSAT, waterKind: "sea" }).hasSled).toBe(true);
    expect(
      getHome({ place: { latitude: 65.61, longitude: -37.64 }, waterKind: "sea" }).hasSled,
    ).toBe(true);
    expect(getHome({ place: NUUK, waterKind: "sea" }).hasSled).toBe(false);
    expect(getNames(watch({ place: ILULISSAT, ...WINTER }))).toContain("sled1");
  });

  it("has musk oxen at Kangerlussuaq, not in Nuuk or on Svalbard", () => {
    const hasOxen = (place) => getHome({ place, waterKind: "sea" }).hasMuskOxen;
    expect(hasOxen({ latitude: 67.01, longitude: -50.69 })).toBe(true);
    expect(hasOxen({ latitude: 69.12, longitude: -105.05 })).toBe(true);
    expect(hasOxen(NUUK)).toBe(false);
    expect(hasOxen(LONGYEARBYEN)).toBe(false);
  });

  it("has small penguins in summer and emperors on the winter ice", () => {
    const summer = getNames(watch({ place: CASEY, ...SUMMER }));
    expect(summer).toContain("adelie1");
    expect(summer).toContain("adelieSlides");
    expect(summer).toContain("skua");
    expect(summer).not.toContain("emperor");
    const winter = getNames(watch({ place: CASEY, ...WINTER, minutes: 10 }));
    expect(winter).toContain("emperorBows");
    expect(winter).not.toContain("adelie");
    expect(winter).not.toContain("skua");
  });

  it("has whales and a boat in open water, and seals on the ice", () => {
    const summer = getNames(watch(SUMMER));
    for (const name of ["humpback", "fluke", "motorBoat", "brownFox", "ternUp"]) {
      expect(summer).toContain(name);
    }
    expect(summer).not.toContain("seal");
    const winter = getNames(watch({ place: UTQIAGVIK, ...WINTER }));
    expect(winter).toContain("seal");
    for (const name of ["beluga", "motorBoat", "ternUp", "brownFox"]) {
      expect(winter).not.toContain(name);
    }
  });

  it("has the far coast and the icebergs of the place, and only the horizon at a flat coast", () => {
    const getStill = (place, waterKind) =>
      getNames(watch({ place, waterKind, ...SUMMER, minutes: 0.1 }));
    expect(getStill(NUUK)).toContain("bergArch");
    expect(getStill(NUUK)).toContain("fjordCoast");
    expect(getStill(LONGYEARBYEN)).not.toContain("bergArch");
    for (const names of [getStill(UTQIAGVIK), getStill(VOSTOK, "none")]) {
      expect([...names].some((name) => /^(berg|fjordCoast|iceCoast)/.test(name))).toBe(false);
    }
  });

  it("sends up one balloon at noon, and lets it climb out of the picture", () => {
    const getBalloon = (all) => all.find(({ piece }) => piece === "balloon");
    const { moments } = watch({ place: CASEY, ...SUMMER, clock: 11, minutes: 60, step: 1 });
    const seen = moments.map(getBalloon).filter(Boolean);
    expect(seen.length).toBeGreaterThan(60);
    expect(seen.length).toBeLessThan(200);
    expect(seen.at(-1).x > 640 || seen.at(-1).foot < 0).toBe(true);
    const storm = { place: CASEY, ...SUMMER, clock: 11.2, minutes: 6, weather: { isStormy: true } };
    expect(getNames(watch(storm))).not.toContain("balloon");
  });

  it("keeps the reindeer away from people by day", () => {
    const getRows = (clock) =>
      watch({ ...SUMMER, clock, minutes: 100, days: 3 })
        .moments.flat()
        .filter(({ piece }) => piece.startsWith("reindeer"))
        .map(({ foot }) => foot);
    expect(getRows(12).length).toBeGreaterThan(0);
    expect(Math.max(...getRows(12))).toBeLessThan(250);
    expect(Math.max(...getRows(1))).toBeGreaterThan(270);
  });

  it("has flowers only in the arctic summer, and bare gravel in Antarctica", () => {
    const getValues = (options) => watch({ minutes: 0.1, ...options }).values;
    expect(getValues(SUMMER).uBloom).toBe(1);
    expect(getValues(SUMMER).uBarren).toBe(0);
    expect(getValues(WINTER).uBloom).toBe(0);
    expect(getValues({ place: CASEY, ...SUMMER })).toMatchObject({ uBloom: 0, uBarren: 1 });
  });
});
