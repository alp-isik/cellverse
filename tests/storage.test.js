// @vitest-environment jsdom
// The values the page saves in the browser's storage and reads back.

import { afterEach, describe, expect, it } from "vitest";
import { isObject } from "../src/core/checks.js";
import { readSavedFlag, readSavedJson, saveFlag, saveJson } from "../src/core/storage.js";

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

describe("saveJson", () => {
  it("saves the value as JSON text", () => {
    saveJson("test", { a: 1 });
    expect(localStorage.getItem("test")).toBe('{"a":1}');
  });
});

describe("readSavedFlag and saveFlag", () => {
  it("saves yes and removes it again", () => {
    expect(readSavedFlag("test")).toBe(false);
    saveFlag("test", true);
    expect(localStorage.getItem("test")).toBe("yes");
    expect(readSavedFlag("test")).toBe(true);
    saveFlag("test", false);
    expect(localStorage.getItem("test")).toBe(null);
    expect(readSavedFlag("test")).toBe(false);
  });
});
