// The Sydney ferry: it shows only while the skyline shows the Opera House (see skyline.js). It waits at
// a quay just right of the Opera House, sails out to the left along the far shore, and comes back.
// It sails on open water only, so spring and autumn draw it, after their lake and before their land.
// Winter has ice, and summer has no skyline.

import { FINE_PIXEL, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { LANDMARK_X, isLandmarkShown } from "../places/skyline.js";
import { isNight } from "../sky/sky-colors.js";
import { isTooStormyToBeOut } from "../weather/wind.js";

// The ferry glows nowhere but its windows, so the sky's tint darkens its colors at night.
const FERRY_COLORS = {
  cream: "#efe6cc",
  yellow: "#d9a92e",
  green: "#2e5e3a",
  window: "#33363f",
};
const LIT_WINDOW_COLOR = "#ffd98a";

// One character per fine pixel: c the cream decks, y the yellow funnel and trim, g the green hull,
// k the windows. It is about 35 m long, close to the far shore: 8 steps (see the size table in
// docs/sizes.md). The ferry has a bow at both ends, like the real Sydney ferries, so it needs no
// mirrored picture when it turns.
const FERRY = [
  ".......yy.......",
  "......cccc......",
  "..cccccccccccc..",
  "..cckkckkckkcc..",
  ".yyyyyyyyyyyyyy.",
  "gggggggggggggggg",
  ".gggggggggggggg.",
];
// The water line of the ferry, just below the far shore line (y 98 to 100).
const FERRY_WATER_Y = 104;
// The quay is just right of the Opera House. The ferry turns back at FERRY_TURN_X.
const FERRY_QUAY_X = LANDMARK_X + 36;
const FERRY_TURN_X = 130;
// In grid steps per second.
const FERRY_SPEED = 2;
const FERRY_WAIT_SECONDS = 12;

// The ferry's left x at a time. The trip goes around in a loop: wait at the quay, sail left to the
// turn, and sail back. In a storm it stays at the quay.
function getFerryX(time) {
  if (isTooStormyToBeOut()) {
    return FERRY_QUAY_X;
  }
  const sailSeconds = (FERRY_QUAY_X - FERRY_TURN_X) / FERRY_SPEED;
  const loopSeconds = FERRY_WAIT_SECONDS + 2 * sailSeconds;
  let secondsInLoop = time % loopSeconds;

  if (secondsInLoop < FERRY_WAIT_SECONDS) {
    return FERRY_QUAY_X;
  }
  secondsInLoop -= FERRY_WAIT_SECONDS;
  if (secondsInLoop < sailSeconds) {
    return FERRY_QUAY_X - secondsInLoop * FERRY_SPEED;
  }
  secondsInLoop -= sailSeconds;
  return FERRY_TURN_X + secondsInLoop * FERRY_SPEED;
}

// Draws the ferry, if the Opera House shows. sky gives the tint, and at night the windows light up.
export function drawSydneyFerry(time, sky) {
  if (!isLandmarkShown("Sydney Opera House")) {
    return;
  }
  const colors = tintColors(FERRY_COLORS, sky.colors.tint, sky.colors.tintAmount);
  let windowColor = colors.window;
  if (isNight(sky)) {
    windowColor = LIT_WINDOW_COLOR;
  }
  const palette = { c: colors.cream, y: colors.yellow, g: colors.green, k: windowColor };
  const x = toFinePixel(getFerryX(time));
  const y = FERRY_WATER_Y - FERRY.length * FINE_PIXEL;
  drawColorPicture(FERRY, palette, x, y, FINE_PIXEL);
}
