// Who is in the painted mountain valley, and in which season. It follows from the clock alone.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/valley/fine/sprites.json";
import { makeLife } from "../src/painted/views/valley/life.js";
import { getNames, watchLife } from "./watch-life.js";

const SUMMER = 1;
const DEEP_WINTER = 4;

// All that shows in some minutes from an hour on (see watch-life.js).
function watch(at, { clock = 11, minutes = 12, step = 0.5 } = {}) {
  return watchLife({ makeLife, list }, { clock, minutes, step, dusk: 21, season: { at } });
}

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
