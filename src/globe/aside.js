// On a wide window the whole Earth stands on the right, and the words of the page have the room on the left. As someone comes closer,
// the Earth glides to the middle.
import { NEAREST } from "./view.js";

const WIDE = "(width > 60rem) and (height > 30rem) and (min-aspect-ratio: 5/4)";
// How far the middle of the Earth goes to the right, as a part of the width of the window.
const SHIFT_SHARE = 0.16;
// The height of the view, from 0 (nearest) to 1 (the whole Earth), where the Earth begins to go aside, and where it stands there.
const START = 0.55;
const END = 0.95;

const wide = matchMedia(WIDE);

// From 0 to 1: how much of the whole Earth shows, softly.
export function getWholeness(distance, homeDistance) {
  const height = (distance - NEAREST) / (homeDistance - NEAREST);
  const part = Math.min(1, Math.max(0, (height - START) / (END - START)));
  return part * part * (3 - 2 * part);
}

// In pixels, to the right.
export const getShift = (width, distance, homeDistance) =>
  wide.matches ? SHIFT_SHARE * width * getWholeness(distance, homeDistance) : 0;
