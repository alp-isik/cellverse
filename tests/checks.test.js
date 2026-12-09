// The checks for values read back from the browser's storage.

import { afterEach, describe, expect, it } from "vitest";
import { isObject, readSavedJson } from "../src/core/checks.js";

afterEach(() => {
  localStorage.clear();
});

describe("readSavedJson", () => {
  it("gives the saved value when it is in the right form", () => {
    localStorage.setItem("test", '{"a":1}');
    expect(readSavedJson("test", isObject)).toEqual({ a: 1 });
  });

  it("gives null when nothing is saved, the JSON is broken or the form is wrong", () => {
    expect(readSavedJson("test", isObject)).toBe(null);
    localStorage.setItem("test", "{broken");
    expect(readSavedJson("test", isObject)).toBe(null);
    localStorage.setItem("test", "5");
    expect(readSavedJson("test", isObject)).toBe(null);
  });
});
