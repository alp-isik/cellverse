// The real date, time, season and weather, and the scene that fits them: does the page show them, and the way back to them.

import { getTestValue, setTestValue } from "../core/test-values.js";
import { isRealTime, resetPageTime } from "../core/time.js";
import { dropChosenScene, hasChosenScene } from "../painted/painted-scenes.js";
import { isTourMode } from "./camera.js";

// What the menu picks, and what only an address can change of the weather.
const CHANGES = ["season", "weather", "temperature", "clouds", "wind", "windfrom", "hour", "tour"];

// True when the hour, the date and the weather that show are the real ones. The scene can still be a chosen one.
export function isMomentOfNow() {
  return isRealTime() && getTestValue("season") === null && getTestValue("weather") === null;
}

export function isShowingNow() {
  return isMomentOfNow() && !isTourMode() && !hasChosenScene();
}

export function showNow() {
  CHANGES.forEach((name) => setTestValue(name, null));
  dropChosenScene();
  resetPageTime();
}
