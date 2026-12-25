// On a wide window the whole Earth stands on the left, and the words of the page have the room on the right. As someone comes closer,
// or when a place or a camera has the words, the Earth is in the middle.
import { NEAREST } from "./view.js";

// The same words stand in page.css.
const WIDE = "(width > 60rem) and (height > 30rem) and (min-aspect-ratio: 5/4)";
// How far the middle of the Earth goes to the left, as a part of the width of the window.
const SHIFT_SHARE = 0.16;
// The height of the view, from 0 (nearest) to 1 (the whole Earth), where the Earth begins to go aside, and where it stands there.
const START = 0.55;
const END = 0.95;
const MOVE_MS = 160;

export function createAside() {
  const wide = matchMedia(WIDE);
  let hasRoom = true;
  let share = 1;
  let wholeness = 1;
  let lastMs = 0;

  return {
    // If the words of the page show. A camera and a place have their own. Gives true when that is new.
    setRoom(next) {
      const isNew = next !== hasRoom;
      hasRoom = next;
      return isNew;
    },
    isWide: () => wide.matches,
    // True while the whole Earth shows, or almost.
    isWhole: () => wholeness > 0.9,
    // Gives true while it moves.
    step(nowMs) {
      const ms = Math.min(50, nowMs - lastMs);
      lastMs = nowMs;
      const way = (hasRoom ? 1 : 0) - share;
      share = Math.abs(way) < 0.002 ? share + way : share + way * (1 - Math.exp(-ms / MOVE_MS));
      return way !== 0;
    },
    getShift(width, distance, homeDistance) {
      const height = (distance - NEAREST) / (homeDistance - NEAREST);
      const part = Math.min(1, Math.max(0, (height - START) / (END - START)));
      wholeness = part * part * (3 - 2 * part);
      return wide.matches ? SHIFT_SHARE * width * wholeness * share : 0;
    },
  };
}
