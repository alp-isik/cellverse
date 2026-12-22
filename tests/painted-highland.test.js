// Who lives in the painted high dry land, in which land and at which hour. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import list from "../src/painted/views/highland/fine/sprites.json";
import { getLand, makeLife } from "../src/painted/views/highland/life.js";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.6, isStormy: false };
const LA_PAZ = { latitude: -16.5, longitude: -68.15 };
const LHASA = { latitude: 29.65, longitude: 91.1 };
const KASHGAR = { latitude: 39.47, longitude: 75.99 };

// All that shows in some minutes from an hour on: { moments (the sprites of each one), glows, lines, values }.
function watch({ place = LA_PAZ, yearMonth = 6.5, clock = 10, minutes = 90, step = 2, ...more }) {
  const { weather = {}, season = {} } = more;
  const drawn = [];
  let glows = 0;
  let lines = 0;
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addLine: () => (lines += 1),
      addGlow: () => (glows += 1),
    },
  });
  const moments = [];
  let info;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    const hour = clock + seconds / 3600;
    const night = hour < 5 || hour > 20 ? 1 : 0;
    info = life.draw({
      time: START + hour * 3600,
      clock: hour % 24,
      hour: { night, lamp: night, beams: 1 - night, lowSun: 0, shadow: 0.6 },
      season: getSeason({ at: 0.4, dry: 1, ...season }),
      yearMonth,
      place,
      weather: { ...CLEAR, ...weather },
      sun: { x: 320, y: 40, isSun: night === 0, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow && mode !== MODE.mirror));
  }
  return { moments, glows, lines, ...info };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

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
    const { moments } = watch({ clock: 6.6, minutes: 12 * 60, step: 1 });
    const getHerder = (all) => all.find(({ piece }) => piece.startsWith("herder"));
    const getFirst = (all) => all.find(({ piece }) => piece.startsWith("llama"));
    for (const getPlace of [getHerder, getFirst]) {
      const places = moments.map(getPlace);
      expect(places.filter(Boolean).length).toBeGreaterThan(30000);
      places.forEach((place, i) => {
        const before = places[i - 1];
        if (place && before) {
          expect(Math.hypot(place.x - before.x, place.foot - before.foot)).toBeLessThan(32);
        }
      });
    }
  });

  it("lights the windows in the evening, and is dark late at night", () => {
    expect(watch({ clock: 20.5, minutes: 0.1 }).glows).toBeGreaterThan(0);
    expect(getNames(watch({ clock: 1, minutes: 1 })).size).toBeGreaterThan(5);
    const late = watch({ clock: 2, minutes: 0.1, season: { snowfall: 1 } });
    expect(late.sounds.isSilentNight).toBe(true);
  });
});
