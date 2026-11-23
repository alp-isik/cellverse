// The sailboat: it sails along the horizon between the lighthouse in summer and the pier on the cape
// in the join between spring and summer (CAPE_PIER in joins.js), and waits at each end. Far away, it
// looks small, like a ship on the horizon. It crosses summer and the join, so each piece (a season or
// a join) draws it with drawBoatOnPiece, after its water and before its land.
// It uses WORLD_SPACING and SEASON_ORDER from camera.js, so it loads after camera.js.

import { FINE_PIXEL, HORIZON_Y, SCENE_MARGIN, WIDTH, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { LIGHTHOUSE_DOCK } from "../seasons/summer.js";
import { CAPE_PIER, JOIN_WIDTH, SEASON_ORDER, WORLD_SPACING } from "./layout.js";
import { getWeatherLook } from "../weather/weather.js";
import { getWindSpeed } from "../weather/wind.js";

// The boat glows nowhere, so the sky's tint darkens its colors at night, like the scenes.
const BOAT_COLORS = {
  sail: "#f4f1e8",
  sailShade: "#cfd3d8",
  mast: "#5a3a26",
  hull: "#8a3b2e",
};

// One character per fine pixel: w is the sail, s its shaded side, m the mast and h the hull.
// It is drawn like this when it sails left, and mirrored when it sails right.
const SAILBOAT = [
  "....w.....",
  "....ws....",
  "....wss...",
  "....wsss..",
  "....wssss.",
  "....m.....",
  "hhhhhhhhhh",
  ".hhhhhhhh.",
];
const SAILBOAT_MIRRORED = SAILBOAT.map((row) => row.split("").reverse().join(""));
const BOAT_WIDTH = SAILBOAT[0].length * FINE_PIXEL;

// The boat's x is in summer's own x: 0 is summer's left edge, and the join before summer starts
// JOIN_WIDTH to the left. It waits at the end of the lighthouse dock (LIGHTHOUSE_DOCK in summer.js),
// and just right of the pier's end.
// Its hull sits at the height of the pier's deck, on the horizon.
const BOAT_Y = HORIZON_Y - 4.5;
const BOAT_AT_PIER_X = CAPE_PIER.fromX + CAPE_PIER.length + FINE_PIXEL - JOIN_WIDTH;
// In grid steps per second. The trip takes about 1.5 minutes.
const BOAT_SPEED = 3;
const BOAT_WAIT_SECONDS = 15;

// Where the boat waits at the lighthouse. It is worked out when the boat is drawn, not when this file
// loads, because summer.js loads this file before it has made LIGHTHOUSE_DOCK.
function getBoatAtLighthouseX() {
  return LIGHTHOUSE_DOCK.fromX - BOAT_WIDTH - FINE_PIXEL;
}

// From this wind speed in km/h, the boat stays at the lighthouse dock.
const STRONG_WIND_SPEED = 40;

// True in a storm or a strong wind, when no one takes the boat out.
function isTooStormyToSail() {
  if (getWeatherLook().thunder || getWindSpeed() >= STRONG_WIND_SPEED) {
    return true;
  }
  return false;
}

// Where the boat is at a time: { x, isGoingLeft }. The trip goes around in a loop: wait at the
// lighthouse, sail to the pier, wait there, and sail back. In a storm it stays at the lighthouse.
function getBoatPlace(time) {
  const atLighthouseX = getBoatAtLighthouseX();
  if (isTooStormyToSail()) {
    return { x: atLighthouseX, isGoingLeft: true };
  }
  const sailSeconds = (atLighthouseX - BOAT_AT_PIER_X) / BOAT_SPEED;
  const loopSeconds = 2 * (BOAT_WAIT_SECONDS + sailSeconds);
  let secondsInLoop = time % loopSeconds;

  if (secondsInLoop < BOAT_WAIT_SECONDS) {
    return { x: atLighthouseX, isGoingLeft: true };
  }
  secondsInLoop -= BOAT_WAIT_SECONDS;
  if (secondsInLoop < sailSeconds) {
    return { x: atLighthouseX - secondsInLoop * BOAT_SPEED, isGoingLeft: true };
  }
  secondsInLoop -= sailSeconds;
  if (secondsInLoop < BOAT_WAIT_SECONDS) {
    return { x: BOAT_AT_PIER_X, isGoingLeft: false };
  }
  secondsInLoop -= BOAT_WAIT_SECONDS;
  return { x: BOAT_AT_PIER_X + secondsInLoop * BOAT_SPEED, isGoingLeft: false };
}

// Draws the boat on a piece, if it is there. pieceWorldX is where the piece starts in the world
// (summer starts at 0). The world goes around, so the boat's x is turned into the piece's own x
// the short way around. sky gives the tint for the boat's colors.
export function drawBoatOnPiece(pieceWorldX, time, sky) {
  const place = getBoatPlace(time);
  const worldLength = SEASON_ORDER.length * WORLD_SPACING;
  let x = (place.x - pieceWorldX) % worldLength;
  if (x < -worldLength / 2) {
    x += worldLength;
  }
  if (x > worldLength / 2) {
    x -= worldLength;
  }
  // A piece's layer reaches SCENE_MARGIN past both edges.
  if (x < -SCENE_MARGIN - BOAT_WIDTH || x > WIDTH + SCENE_MARGIN) {
    return;
  }

  const colors = tintColors(BOAT_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = { w: colors.sail, s: colors.sailShade, m: colors.mast, h: colors.hull };
  let rows = SAILBOAT_MIRRORED;
  if (place.isGoingLeft) {
    rows = SAILBOAT;
  }
  drawColorPicture(rows, palette, toFinePixel(x), BOAT_Y, FINE_PIXEL);
}
