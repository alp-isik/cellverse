// What happens at the end of the Avenue de Camoëns, and when.

import { describe, expect, it } from "vitest";
import list from "../src/painted/views/camoens/fine/sprites.json";
import { makeLife } from "../src/painted/views/camoens/life.js";
import { getNames, watchLife } from "./watch-life.js";

const watch = (options) =>
  watchLife({ makeLife, list }, { minutes: 1, step: 5, season: { at: 1 }, ...options });
// Months since 1 January.
const [JUNE, OCTOBER] = [5.5, 9.8];

describe("the Avenue de Camoëns", () => {
  it("keeps the Eiffel Tower dark at night", () => {
    const { values } = watch({ clock: 22, yearMonth: JUNE });
    expect(values.uFloodLight ?? 0).toBe(0);
  });

  it("lights its 2 lamps at night, and not by day", () => {
    const night = watch({ clock: 22, yearMonth: OCTOBER });
    const day = watch({ clock: 12, yearMonth: OCTOBER });
    // The lamps and the glow of the city over the horizon.
    expect(night.glows).toBeGreaterThan(day.glows);
    expect(day.glows).toBe(0);
    expect(night.values.uPosts).toHaveLength(2);
  });

  it("has swifts from May to July, and none in the rain or in autumn", () => {
    const getBirds = (options) => [...getNames(watch({ clock: 12, ...options }))].join();
    expect(getBirds({ yearMonth: JUNE })).toMatch(/swallow/);
    expect(getBirds({ yearMonth: JUNE, weather: { rain: 1 } })).toBe("");
    expect(getBirds({ yearMonth: OCTOBER })).toBe("");
  });

  it("lets leaves fall in autumn, and none in summer", () => {
    expect(watch({ clock: 12, yearMonth: OCTOBER, season: { at: 2.6 } }).lines).toBeGreaterThan(0);
    expect(watch({ clock: 12, yearMonth: JUNE }).lines).toBe(0);
  });
});
