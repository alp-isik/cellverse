// Who works and lives on the painted rice steps, and when. It follows from the clock alone.

import { describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import list from "../src/painted/views/rice/fine/sprites.json";
import { makeLife } from "../src/painted/views/rice/life.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * 24 * 3600;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.4, isStormy: false };

// All that shows in some minutes at an hour: { moments (the sprites of each one), values }.
function watch({ clock = 10, minutes = 10, step = 0.5, dry = 0, isDrying = false, weather = {} }) {
  const drawn = [];
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => drawn.push(sprite),
      addFigure: () => {},
      addLine: () => {},
      addGlow: () => {},
    },
    art: { walkerList },
    screen: { setPalettes: vi.fn() },
  });
  const isNight = clock < 5 || clock > 19;
  const moments = [];
  let values;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    ({ values } = life.draw({
      time: START + clock * 3600 + seconds,
      clock,
      hour: { night: isNight ? 1 : 0, lamp: isNight ? 1 : 0, beams: isNight ? 0 : 1, shadow: 0.6 },
      season: getSeason({ at: 1, dry, isDrying }),
      weather: { ...CLEAR, ...weather },
      sun: { x: 320, y: 10, isSun: !isNight, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    }));
    moments.push(drawn.filter(({ mode }) => mode !== MODE.shadow && mode !== MODE.mirror));
  }
  return { moments, values };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("the rice steps", () => {
  it("has a woman who sets seedlings in the wet season, not after the harvest", () => {
    expect(getNames(watch({}))).toContain("planterLow");
    expect(getNames(watch({ dry: 1 }))).not.toContain("planterLow");
  });

  it("gives the farmer his rest at noon, and nobody works at night", () => {
    const noon = getNames(watch({ clock: 12.5 }));
    expect(noon).toContain("farmerDrinks");
    expect(noon).toContain("buffaloLies");
    expect(noon).not.toContain("hoeUp");
    const night = getNames(watch({ clock: 23 }));
    for (const name of ["planterLow", "hoeUp", "farmerDrinks", "duckSwims", "egret"]) {
      expect(night).not.toContain(name);
    }
  });

  it("lets the ducks swim in the flooded field, and walk in the dry one", () => {
    expect(getNames(watch({}))).toContain("duckSwims");
    const dry = getNames(watch({ dry: 1 }));
    expect(dry).not.toContain("duckSwims");
    expect(dry).toContain("duck1");
  });

  it("gets ripe only on the way to the dry season", () => {
    expect(watch({ dry: 0.3, isDrying: true, minutes: 0.1 }).values.uDry).toBeGreaterThan(0.7);
    expect(watch({ dry: 0.3, minutes: 0.1 }).values.uDry).toBe(0);
  });

  it("has more mist in the rain and in the morning than on a clear noon", () => {
    const getMist = (now) => watch({ minutes: 0.1, ...now }).values.uWisps[0];
    const noon = getMist({ clock: 13 });
    expect(getMist({ clock: 7 })).toBeGreaterThan(noon);
    expect(getMist({ clock: 13, weather: { rain: 1 } })).toBeGreaterThan(noon);
  });

  it("makes the buffalo walk, and never jump", () => {
    const { moments } = watch({ step: 0.2, minutes: 8 });
    const getBuffalo = (all) => all.find(({ piece }) => piece.startsWith("buffalo"));
    for (let i = 1; i < moments.length; i++) {
      const [before, now] = [moments[i - 1], moments[i]].map(getBuffalo);
      expect(Math.abs(now.x - before.x)).toBeLessThan(3);
    }
  });
});
