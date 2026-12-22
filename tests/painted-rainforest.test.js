// Who lives in the painted rainforest: other animals in each land, boats on the river and people on the tower.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import list from "../src/painted/views/rainforest/fine/sprites.json";
import { getLand, makeLife } from "../src/painted/views/rainforest/life.js";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.4, isStormy: false };
const MANAUS = { latitude: -3.1, longitude: -60.02 };
const KISANGANI = { latitude: 0.52, longitude: 25.2 };
const KUCHING = { latitude: 1.55, longitude: 110.34 };
const KUALA_LUMPUR = { latitude: 3.14, longitude: 101.69 };
const JAYAPURA = { latitude: -2.53, longitude: 140.72 };
const HILO = { latitude: 19.7, longitude: -155.09 };
const TOAMASINA = { latitude: -18.15, longitude: 49.4 };

// All that shows in some minutes from an hour on: { moments (the sprites of each one), values }.
function watch({ place = MANAUS, clock = 10, minutes = 20, step = 1, night, weather = {} }) {
  const drawn = [];
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addLine: () => {},
      addGlow: () => {},
    },
  });
  const dark = night ?? (clock < 5 || clock > 19 ? 1 : 0);
  const moments = [];
  let info;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    info = life.draw({
      time: START + clock * 3600 + seconds,
      clock: clock + seconds / 3600,
      hour: { night: dark, lamp: dark, beams: 1 - dark, lowSun: 0, shadow: 0.6 },
      season: getSeason({ at: 1, dry: 0 }),
      weather: { ...CLEAR, ...weather },
      place,
      sun: { x: 320, y: 40, isSun: dark === 0, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    });
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow && mode !== MODE.mirror));
  }
  return { moments, ...info };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("the rainforest", () => {
  it("knows which land a place is in", () => {
    expect([MANAUS, KISANGANI, KUCHING, KUALA_LUMPUR].map(getLand)).toEqual([
      "america",
      "africa",
      "borneo",
      "malaya",
    ]);
    // Hawaii, Madagascar and New Guinea have none of the painted animals.
    for (const place of [HILO, TOAMASINA, JAYAPURA]) {
      expect(getLand(place)).toBe("elsewhere");
    }
  });

  it("has only the animals of each land", () => {
    const own = {
      macawUp: MANAUS,
      howler: MANAUS,
      parrotUp: KISANGANI,
      colobus: KISANGANI,
      hornbillUp: KUCHING,
      orangutan: KUCHING,
    };
    for (const place of [MANAUS, KISANGANI, KUCHING, JAYAPURA]) {
      const names = getNames(watch({ place, minutes: 30 }));
      for (const [name, home] of Object.entries(own)) {
        expect(names.has(name), `${name} at ${place.longitude}`).toBe(place === home);
      }
    }
  });

  it("sends boats down the river by day, and none in a storm", () => {
    const names = getNames(watch({ minutes: 40 }));
    for (const name of ["ship", "longBoat", "canoe1", "canoe2"]) {
      expect(names).toContain(name);
    }
    expect(getNames(watch({ minutes: 40, weather: { isStormy: true } }))).not.toContain("ship");
  });

  it("moves a boat along the river, and never lets it jump", () => {
    const { moments } = watch({ minutes: 30, step: 0.5 });
    const boats = moments.map((all) => all.find(({ piece }) => piece === "longBoat"));
    let seen = 0;
    for (let i = 1; i < boats.length; i++) {
      if (boats[i - 1] && boats[i]) {
        seen += 1;
        expect(Math.abs(boats[i].x - boats[i - 1].x)).toBeLessThan(15);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it("has people on the tower by day, and nobody at night or in the rain", () => {
    const people = ["rangerPoints", "photographer", "visitor"];
    const isThere = (names) => people.some((name) => names.has(name));
    const mornings = [7, 11, 15.5].map((clock) => getNames(watch({ clock, minutes: 5 })));
    expect(mornings.some(isThere)).toBe(true);
    expect(isThere(getNames(watch({ clock: 1, minutes: 5 })))).toBe(false);
    expect(isThere(getNames(watch({ clock: 7, minutes: 5, weather: { rain: 1 } })))).toBe(false);
  });

  it("lets the fruit bats out at dusk, and not over the Amazon", () => {
    const dusk = { clock: 18.5, night: 0.5, minutes: 1 };
    expect(getNames(watch({ ...dusk, place: KUCHING }))).toContain("batUp");
    expect(getNames(watch({ ...dusk, place: MANAUS }))).not.toContain("batUp");
    expect(getNames(watch({ clock: 12, minutes: 1, place: KUCHING }))).not.toContain("batUp");
  });

  it("has more mist in the morning and in the rain than on a clear noon", () => {
    const getMist = (now) => watch({ minutes: 0.1, ...now }).values.uWisps[0];
    const noon = getMist({ clock: 13 });
    expect(getMist({ clock: 7 })).toBeGreaterThan(noon);
    expect(getMist({ clock: 13, weather: { rain: 1 } })).toBeGreaterThan(noon);
  });
});
