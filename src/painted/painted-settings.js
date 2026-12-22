// What the visitor picks for the painted views: the quality ("fine" is 1280 x 720 pixels, "pixel" 640 x 360) and the
// camera ("still", or a slow "drift" from side to side). The browser remembers it. ?quality= and ?camera= in the
// address win, for the tools and for links.

import { isObject } from "../core/checks.js";
import { readSavedJson, saveJson } from "../core/storage.js";
import { getTestValue, setTestValue } from "../core/test-values.js";

const STORAGE_KEY = "cellverse-painted";
// The first one of each is the default.
export const PAINTED_CHOICES = { quality: ["fine", "pixel"], camera: ["still", "drift"] };

const picked = readSavedJson(STORAGE_KEY, isObject) ?? {};

// name: "quality" or "camera".
export function getPaintedSetting(name) {
  const choices = PAINTED_CHOICES[name];
  return [getTestValue(name), picked[name]].find((value) => choices.includes(value)) ?? choices[0];
}

export function setPaintedSetting(name, value) {
  picked[name] = value;
  saveJson(STORAGE_KEY, picked);
  if (getTestValue(name) !== null) {
    setTestValue(name, value);
  }
}
