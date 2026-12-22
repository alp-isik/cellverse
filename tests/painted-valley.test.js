// Who is in the painted mountain valley, and in which season. It follows from the clock alone.

import { describe, expect, it, vi } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import list from "../src/painted/views/valley/fine/sprites.json";
import { makeLife } from "../src/painted/views/valley/life.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import { makeStage } from "../src/painted/whole/stage.js";

const SUMMER = 1;
const DEEP_WINTER = 4;
const START = 20000 * 24 * 3600;

// All that shows in some minutes at an hour: the sprites of each moment.
function watch(at, { clock = 11, minutes = 12, step = 0.5 } = {}) {
  const drawn = [];
  const stage = makeStage(list.pieces);
  const life = makeLife({
    stage: {
      ...stage,
      add: (sprite) => drawn.push(sprite),
      addLine: () => {},
      addFigure: () => {},
    },
    art: { walkerList },
    screen: { setPalettes: vi.fn() },
  });
  const isNight = clock < 5 || clock > 21;
  const moments = [];
  let values;
  for (let seconds = 0; seconds < minutes * 60; seconds += step) {
    drawn.length = 0;
    ({ values } = life.draw({
      time: START + clock * 3600 + seconds,
      clock,
      hour: { night: isNight ? 1 : 0, lamp: isNight ? 1 : 0, beams: isNight ? 0 : 1, shadow: 0.6 },
      season: getSeason({ at }),
      weather: { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.4, isStormy: false },
      sun: { x: 320, y: 60, isSun: !isNight, height: 40 },
      cloudTravel: 0,
      getWind: () => 0.4,
    }));
    moments.push([...drawn]);
  }
  return { moments, values };
}

const getNames = ({ moments }) => new Set(moments.flat().map(({ piece }) => piece));

describe("the valley", () => {
  it("has cows in summer and skiers in deep winter, never both", () => {
    const summer = getNames(watch(SUMMER));
    const winter = getNames(watch(DEEP_WINTER));
    expect(summer).toContain("cowGrazes");
    expect(summer).not.toContain("skiGlides");
    expect(winter).toContain("skiGlides");
    expect(winter).not.toContain("cowGrazes");
    expect(winter).not.toContain("marmotSits");
  });

  it("lets the cows lie down at night", () => {
    const night = getNames(watch(SUMMER, { clock: 23, minutes: 3 }));
    expect(night).toContain("cowLies");
    expect(night).not.toContain("cowGrazes");
  });

  it("makes a cow walk, and never jump", () => {
    const isCow = ({ piece, mode = 0 }) => piece.startsWith("cow") && mode === 0;
    const { moments } = watch(SUMMER, { step: 0.2, minutes: 6 });
    for (let i = 1; i < moments.length; i++) {
      const [before, now] = [moments[i - 1], moments[i]].map((all) => all.filter(isCow));
      now.forEach(({ x }, cow) => expect(Math.abs(x - before[cow].x)).toBeLessThan(1.2));
    }
  });

  it("has more water in the fall when the snow melts than in deep winter", () => {
    const [spring, winter] = [0.1, DEEP_WINTER].map(
      (at) => watch(at, { minutes: 0.1 }).values.uFall[3],
    );
    expect(spring).toBeGreaterThan(winter);
  });
});
