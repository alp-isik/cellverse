// The test values in the address: getTestValue keeps the parsed address, so it must still see every
// change, from setTestValue and from any other change of the address.

import { afterEach, describe, expect, it } from "vitest";
import { getTestValue, setTestValue } from "../src/core/test-values.js";

afterEach(() => {
  history.replaceState(null, "", "?");
});

describe("getTestValue", () => {
  it("reads a value, an empty value and a missing value", () => {
    history.replaceState(null, "", "?season=winter&globe");
    expect(getTestValue("season")).toBe("winter");
    expect(getTestValue("globe")).toBe("");
    expect(getTestValue("hour")).toBe(null);
  });

  it("sees a change made with setTestValue", () => {
    setTestValue("season", "spring");
    expect(getTestValue("season")).toBe("spring");
    setTestValue("season", null);
    expect(getTestValue("season")).toBe(null);
  });

  it("sees a change of the address made somewhere else", () => {
    history.replaceState(null, "", "?hour=6");
    expect(getTestValue("hour")).toBe("6");
    history.replaceState(null, "", "?hour=18");
    expect(getTestValue("hour")).toBe("18");
  });
});
