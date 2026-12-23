// The visitor's own place, kept in the browser (localStorage): the page shows it at once on the next visit, and does not ask for
// the location again after a no.

import { isObject, isOnEarth } from "../core/checks.js";
import { readSavedJson, saveJson } from "../core/storage.js";

const KEY = "digitalClockPlace";
const DECLINED = "declined";

// Gives { latitude, longitude }, "declined" after a no to the location question, or null.
export function readPlaceAnswer() {
  return readSavedJson(
    KEY,
    (saved) =>
      saved === DECLINED || (isObject(saved) && isOnEarth(saved.latitude, saved.longitude)),
  );
}

// Gives { latitude, longitude }, or null.
export function readSavedPlace() {
  const answer = readPlaceAnswer();
  return answer === DECLINED ? null : answer;
}

export function savePlace({ latitude, longitude }) {
  saveJson(KEY, { latitude, longitude });
}

export function saveDeclined() {
  saveJson(KEY, DECLINED);
}
