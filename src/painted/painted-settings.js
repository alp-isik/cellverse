// What the visitor picks for the painted views: the quality ("fine" is 1280 x 720 pixels, "pixel" 640 x 360). The browser
// remembers it. ?quality= in the address wins, for the tools and for links.

import { isObject } from "../core/checks.js";
import { readSavedJson, saveJson } from "../core/storage.js";
import { getTestValue, setTestValue } from "../core/test-values.js";

const STORAGE_KEY = "cellverse-painted";
// The first one is the default.
export const QUALITIES = ["fine", "pixel"];

let picked = readSavedJson(STORAGE_KEY, isObject)?.quality;

export function getPickedQuality() {
  return (
    [getTestValue("quality"), picked].find((value) => QUALITIES.includes(value)) ?? QUALITIES[0]
  );
}

export function pickQuality(quality) {
  picked = quality;
  saveJson(STORAGE_KEY, { quality });
  if (getTestValue("quality") !== null) {
    setTestValue("quality", quality);
  }
}
