// Settled snow turns the ground colors white, and only those.

import { afterEach, describe, expect, it } from "vitest";
import { addSettledSnow } from "../src/background/weather/snow.js";

afterEach(() => {
  history.replaceState(null, "", "/");
});

describe("addSettledSnow", () => {
  it("changes nothing when it does not snow", () => {
    const colors = { grass: "#000000", trunk: "#000000" };
    expect(addSettledSnow(colors, ["grass"])).toBe(colors);
  });

  it("turns only the ground colors toward white in a test snow", () => {
    history.replaceState(null, "", "/?weather=snow");
    const snowy = addSettledSnow({ grass: "#000000", trunk: "#000000" }, ["grass"]);
    expect(snowy.grass).not.toBe("#000000");
    expect(snowy.trunk).toBe("#000000");
  });
});
