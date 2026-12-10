// The kind of birds on a trip across the sky follows the season, true to nature.

import { describe, expect, it } from "vitest";
import { getBirdKind } from "../src/background/life/birds.js";

// Trips 0 to 99, to see each kind that a rule allows.
function getKinds(birdCount, season) {
  const kinds = new Set();
  for (let trip = 0; trip < 100; trip++) {
    kinds.add(getBirdKind(trip, birdCount, season));
  }
  return kinds;
}

describe("getBirdKind", () => {
  it("makes a big flock geese in spring and autumn", () => {
    expect(getKinds(7, "spring")).toEqual(new Set(["goose"]));
    expect(getKinds(7, "autumn")).toEqual(new Set(["goose"]));
  });

  it("has no geese in summer and winter", () => {
    expect(getKinds(7, "summer").has("goose")).toBe(false);
    expect(getKinds(7, "winter").has("goose")).toBe(false);
  });

  it("makes some small groups gulls and the rest black birds", () => {
    expect(getKinds(2, "summer")).toEqual(new Set(["gull", "black"]));
    expect(getKinds(1, "winter")).toEqual(new Set(["gull", "black"]));
  });
});
