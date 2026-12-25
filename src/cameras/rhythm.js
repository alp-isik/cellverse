// How often the source of a camera takes a new picture. Many take fewer in the dark, and none is asked for the same picture twice.
import { getSunHeight } from "../globe/sky/sun.js";

const DUSK_DEGREES = -6;

// The minutes from one picture to the next, or null when the source does not say it.
export function getMinutesNow({ everyMinutes, ...place }, date) {
  if (everyMinutes === undefined) {
    return null;
  }
  return getSunHeight(date, place) > DUSK_DEGREES ? everyMinutes.day : everyMinutes.night;
}
