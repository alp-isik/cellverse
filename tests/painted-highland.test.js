// Who lives in the painted high dry land, in which land and at which hour. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/highland/fine/sprites.json";
import { getLand, makeLife } from "../src/painted/views/highland/life.js";
import { getNames, watchLife } from "./watch-life.js";

const LA_PAZ = { latitude: -16.5, longitude: -68.15 };
const LHASA = { latitude: 29.65, longitude: 91.1 };
const KASHGAR = { latitude: 39.47, longitude: 75.99 };

// All that shows in some minutes from an hour on (see watch-life.js).
function watch({ clock = 10, minutes = 90, step = 4, place = LA_PAZ, yearMonth = 6.5, ...more }) {
  const season = { at: 0.4, dry: 1, ...more.season };
  return watchLife({ makeLife, list }, { clock, minutes, step, place, yearMonth, ...more, season });
}

describe("the high dry land", () => {
  it("knows its lands", () => {
    expect(getLand(LA_PAZ)).toBe("andes");
    expect(getLand({ latitude: 4.6, longitude: -74.1 })).toBe("andes");
    expect(getLand(LHASA)).toBe("himalaya");
    // Leh, and Golmud in the north of Tibet.
    expect(getLand({ latitude: 34.16, longitude: 77.58 })).toBe("himalaya");
    expect(getLand({ latitude: 36.41, longitude: 94.9 })).toBe("himalaya");
    expect(getLand(KASHGAR)).toBe("innerAsia");
    expect(getLand({ latitude: 34.8, longitude: 67.8 })).toBe("innerAsia");
  });

  it("has llamas, flamingos and a condor only in the Andes", () => {
    const andes = getNames(watch({ minutes: 240 }));
    for (const name of [
      ...["llamaGrazes", "alpacaGrazes", "vicuna", "flamingo", "condor", "viscacha", "houseAndes"],
      ...["herderLeans", "dogLies", "hikerLays", "cyclist1", "motorbike", "truck"],
    ]) {
      expect(andes).toContain(name);
    }
    for (const place of [LHASA, KASHGAR]) {
      const names = getNames(watch({ place, minutes: 240 }));
      for (const name of ["llamaGrazes", "vicuna", "flamingo", "condor", "viscacha"]) {
        expect(names).not.toContain(name);
      }
      expect(names).toContain("beardedVulture");
      expect(names).toContain("marmot");
    }
  });

  it("has yaks and flags in Tibet, and sheep and camels in the oases of Inner Asia", () => {
    const tibet = watch({ place: LHASA, minutes: 20 });
    expect(getNames(tibet)).toContain("yakGrazes");
    expect(getNames(tibet)).toContain("houseTibet");
    expect(tibet.lines).toBeGreaterThan(0);
    const kashgar = watch({ place: KASHGAR, minutes: 240 });
    expect(getNames(kashgar)).toContain("sheepGrazes");
    expect(getNames(kashgar)).toContain("camelLies");
    expect(getNames(kashgar)).not.toContain("yakGrazes");
    expect(kashgar.lines).toBe(0);
  });

  it("has geese at the lake in Tibet in summer, and none when it is ice", () => {
    expect(getNames(watch({ place: LHASA, minutes: 1 }))).toContain("goose");
    const winter = { place: LHASA, yearMonth: 0.5, minutes: 1, season: { frost: 1 } };
    expect(getNames(watch(winter))).not.toContain("goose");
  });

  it("has no leaves on the poplar in winter", () => {
    const getHouse = (yearMonth) => getNames(watch({ place: KASHGAR, yearMonth, minutes: 0.1 }));
    expect(getHouse(6)).toContain("houseOasis");
    expect(getHouse(0.5)).toContain("houseOasisBare");
    expect(getHouse(0.5)).not.toContain("houseOasis");
  });

  it("keeps the herd in the corral at night and in a storm, and lets it out by day", () => {
    const getPlaces = (options) =>
      watch({ minutes: 0.1, ...options }).moments[0].filter(({ piece }) =>
        /^(llama|alpaca)/.test(piece),
      );
    // The wall of the corral stands on the rows 222 to 248.
    const isInside = ({ foot }) => foot > 220 && foot < 246;
    for (const options of [
      { clock: 23 },
      { clock: 3 },
      { clock: 12, weather: { isStormy: true } },
    ]) {
      const herd = getPlaces(options);
      expect(herd).toHaveLength(7);
      expect(herd.every(isInside)).toBe(true);
    }
    expect(getPlaces({ clock: 10 }).some(isInside)).toBe(false);
  });

  it("walks the herd and its herder through the day and never lets them jump", () => {
    const getHerder = (all) => all.find(({ piece }) => piece.startsWith("herder"));
    const getFirst = (all) => all.find(({ piece }) => piece.startsWith("llama"));
    const getLongestJump = ({ moments }, getPlace) => {
      const places = moments.map(getPlace);
      const jumps = places.map((place, i) => {
        const before = places[i - 1];
        return place && before ? Math.hypot(place.x - before.x, place.foot - before.foot) : 0;
      });
      return Math.max(...jumps);
    };
    // They set out at these hours, and are there within some minutes: every second counts then.
    const onTheWay = [6.65, 11.55, 14.15, 17.75, 18.05].map((clock) =>
      watch({ clock, minutes: 14, step: 1 }),
    );
    // The rest of the day they stand, sit and eat at one place.
    const day = watch({ clock: 6.6, minutes: 12 * 60, step: 20 });
    for (const getPlace of [getHerder, getFirst]) {
      expect(day.moments.map(getPlace).filter(Boolean).length).toBeGreaterThan(1500);
      for (const walk of onTheWay) {
        expect(getLongestJump(walk, getPlace)).toBeLessThan(32);
      }
    }
    const standing = watch({ clock: 8, minutes: 180, step: 20 });
    expect(getLongestJump(standing, getHerder)).toBeLessThan(32);
  });

  it("lights the windows in the evening, and is dark late at night", () => {
    expect(watch({ clock: 20.5, minutes: 0.1 }).glows).toBeGreaterThan(0);
    expect(getNames(watch({ clock: 1, minutes: 1 })).size).toBeGreaterThan(5);
    const late = watch({ clock: 2, minutes: 0.1, season: { snowfall: 1 } });
    expect(late.sounds.isSilentNight).toBe(true);
  });
});
