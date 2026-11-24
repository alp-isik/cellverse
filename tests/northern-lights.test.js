// The northern lights show only near the poles.

import { describe, expect, it } from "vitest";
import { isAuroraPlace } from "../src/background/sky/northern-lights.js";

describe("isAuroraPlace", () => {
  it("shows them far in the north and far in the south", () => {
    expect(isAuroraPlace(59.91)).toBe(true); // Oslo
    expect(isAuroraPlace(69.65)).toBe(true); // Tromsø
    expect(isAuroraPlace(-60)).toBe(true); // far in the south
  });

  it("does not show them closer to the equator", () => {
    expect(isAuroraPlace(39.93)).toBe(false); // Ankara
    expect(isAuroraPlace(48.86)).toBe(false); // Paris
    expect(isAuroraPlace(-33.87)).toBe(false); // Sydney
  });
});
