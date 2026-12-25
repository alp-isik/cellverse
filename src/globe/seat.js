// Where the whole Earth stands in the window, and how large. Something may cover a part of the window, such as "About": then the Earth
// takes its seat in the middle of the rest.
import { DEGREES } from "./sphere.js";

export const VIEW_DEGREES = 30;
// The Earth fills so much of the height of its room, or of its width when that is smaller.
const HEIGHT_SHARE = 0.82;
const WIDTH_SHARE = 0.92;
// In a room that is higher than wide, the Earth stands so much of the height above the middle, and higher where the words and
// buttons under it need the room.
const LIFT_SHARE = 0.07;
const WORDS_PIXELS = 215;

const NO_COVER = { right: 0, bottom: 0 };

const getRadius = (width, height) => Math.min(HEIGHT_SHARE * height, WIDTH_SHARE * width) / 2;

function getLift(width, height) {
  if (height <= width) {
    return 0;
  }
  const roomAbove = height / 2 - getRadius(width, height);
  const forWords = WORDS_PIXELS - roomAbove;
  return Math.min(roomAbove, Math.max(LIFT_SHARE * height, forWords));
}

// cover: how many pixels are covered at the right and at the bottom. Gives x and y of the middle of the Earth in the window, the
// width of the room that is free, and the distance from which the whole Earth shows.
export function getSeat(width, height, { right, bottom } = NO_COVER) {
  const room = { width: Math.max(1, width - right), height: Math.max(1, height - bottom) };
  // What covers the bottom covers the words too.
  const lift = bottom > 0 ? 0 : getLift(room.width, room.height);
  const share = getRadius(room.width, room.height) / (height / 2);
  return {
    x: room.width / 2,
    y: room.height / 2 - lift,
    roomWidth: room.width,
    distance: 1 / Math.sin(Math.atan(share * Math.tan((VIEW_DEGREES / 2) * DEGREES))),
  };
}

const easeOut = (share) => 1 - (1 - share) ** 3;

// Moves softly from one seat to the next. use: called with the seat of this moment.
export function createSeatGlide(use) {
  let now = null;
  let glide = null;

  function set(seat) {
    now = seat;
    use(seat);
  }

  return {
    moveTo(seat, ms) {
      glide = ms === 0 ? null : { from: now, to: seat, ms, startMs: null };
      if (glide === null) {
        set(seat);
      }
    },
    // Gives true while it moves.
    step(nowMs) {
      if (glide === null) {
        return false;
      }
      glide.startMs ??= nowMs;
      const { from, to, ms, startMs } = glide;
      const time = Math.min(1, (nowMs - startMs) / ms);
      if (time === 1) {
        glide = null;
        set(to);
        return true;
      }
      const share = easeOut(time);
      const mix = (key) => from[key] + (to[key] - from[key]) * share;
      set({ x: mix("x"), y: mix("y"), distance: mix("distance") });
      return true;
    },
  };
}
