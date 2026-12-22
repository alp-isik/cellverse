// The answers of an API for each place, kept for the whole visit, so each place is asked only once.
// The climate (climate.js) and the OpenStreetMap water (osm-water.js) use it.

import { isTimeToAskAgain } from "./retry-wait.js";

// The key of a place, like "59.91,10.75". With 2 decimals it is rounded to about 1 km, which is enough for
// the weather and the climate, and with 3 to about 100 m.
export function getPlaceKey(latitude, longitude, decimals = 2) {
  return latitude.toFixed(decimals) + "," + longitude.toFixed(decimals);
}

// answers holds the answer for each place by key: the answer itself, "asking" while the request runs,
// or { failedAt, failures } after a failed request. readSaved() gives the answer saved in the browser,
// or null. ask(failures) starts the request: it sets answers[key] to "asking" at once, and to the answer
// or the failure when it ends. failures is how many requests for the place failed before.
// Returns the answer, or null while it is not known. The first call for a place starts the request, so
// the page asks again by itself when the place changes. After a failure, it waits (see retry-wait.js).
export function getPlaceAnswer(answers, key, readSaved, ask) {
  const known = answers[key];
  if (known === undefined) {
    const saved = readSaved();
    if (saved !== null) {
      answers[key] = saved;
      return saved;
    }
    ask(0);
    return null;
  }
  if (known === "asking") {
    return null;
  }
  if (known.failedAt !== undefined) {
    if (isTimeToAskAgain(known)) {
      ask(known.failures);
    }
    return null;
  }
  return known;
}
