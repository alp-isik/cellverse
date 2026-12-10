// The birds that fly across the sky: one bird, a small group or a flock, black birds, gulls or geese.
// And the gulls that glide over the summer sea on dry days.

import { FINE_PIXEL, WIDTH, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../drawing/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { isNight } from "../sky/sky-colors.js";

// The bird has two pictures. Switching between them makes the wings flap.
// k is a wing tip, w a wing, b the body and "." is empty. One letter is one grid step.
const BIRD_WINGS_UP = ["k.....k", ".ww.ww.", "...b..."];

const BIRD_WINGS_DOWN = ["...b...", ".ww.ww.", "k.....k"];

// The kinds of birds, with their colors by day. The sky's tint darkens them at dusk and night.
// A black bird uses the sky's own bird color (see drawBirds).
const BIRD_KIND_COLORS = {
  gull: { tip: "#2a2a30", wing: "#f4f4f0", body: "#f4f4f0" },
  goose: { tip: "#3e342c", wing: "#6e6258", body: "#9a8e80" },
};

// The share of small groups (1 to 3 birds) that are gulls.
const GULL_SHARE = 0.4;

// The birds fly across the sky from left to right, one trip after another. Each trip brings
// a new group at its own height: often one bird, sometimes 2 or 3, sometimes a flock.
const BIRD_FLIGHT = { speed: 14, highestY: 25, lowestY: 60 };

// Room behind the first bird for the rest of a flock, in grid steps.
const FLOCK_LENGTH = 30;

// A random head start, so each page load begins with a different trip.
const birdStartDistance = Math.random() * 10000;

// How many birds fly on a trip. pseudoRandom gives every trip its own number, the same in every frame.
function getBirdCount(trip) {
  const chance = pseudoRandom(trip, 11);
  if (chance < 0.5) {
    return 1;
  }
  if (chance < 0.8) {
    return 2 + Math.floor(pseudoRandom(trip, 12) * 2);
  }
  return 5 + Math.floor(pseudoRandom(trip, 13) * 5);
}

// The kind of birds on a trip, true to nature: a big flock in a V in spring or autumn is geese on their
// way north or south. Some small groups are gulls, which live by the sea and the lakes all year.
// The rest are black birds, like crows.
export function getBirdKind(trip, birdCount, season) {
  if (birdCount >= 5 && (season === "spring" || season === "autumn")) {
    return "goose";
  }
  if (birdCount <= 3 && pseudoRandom(trip, 15) < GULL_SHARE) {
    return "gull";
  }
  return "black";
}

// The palette for a kind of bird, for drawColorPicture.
function getBirdPalette(kind, skyColors) {
  if (kind === "black") {
    return { k: skyColors.bird, w: skyColors.bird, b: skyColors.bird };
  }
  const colors = tintColors(BIRD_KIND_COLORS[kind], skyColors.tint, skyColors.tintAmount);
  return { k: colors.tip, w: colors.wing, b: colors.body };
}

// The birds stay away in rain, snow and storms. season picks the kinds of birds.
export function drawBirds(skyColors, time, season) {
  const look = getWeatherLook();
  if (look.rain > 0 || look.snow > 0 || look.thunder) {
    return;
  }
  const tripLength = WIDTH + 20 + FLOCK_LENGTH;
  const distance = birdStartDistance + time * BIRD_FLIGHT.speed;
  // trip counts the trips across the sky. Its number picks the group and the height.
  const trip = Math.floor(distance / tripLength);
  const leaderX = Math.floor(distance % tripLength) - 20;
  const tripY = BIRD_FLIGHT.highestY + pseudoRandom(trip, 14) * (BIRD_FLIGHT.lowestY - BIRD_FLIGHT.highestY);

  const birdCount = getBirdCount(trip);
  const palette = getBirdPalette(getBirdKind(trip, birdCount, season), skyColors);
  for (let i = 0; i < birdCount; i++) {
    // The birds fly in a loose V: each pair is one place further back, one bird above
    // the first bird's line and one below it.
    const placeInFlock = Math.ceil(i / 2);
    let side = 1;
    if (i % 2 === 1) {
      side = -1;
    }
    const x = leaderX - placeInFlock * 6 + Math.round(pseudoRandom(trip, i) * 2);
    // Each bird moves up and down a little and flaps its wings, each at its own moment.
    const y = Math.round(tripY + side * placeInFlock * 3 + Math.sin(time * 2 + i) * 2);
    const isWingsUp = Math.floor(time * 4 + pseudoRandom(i, trip) * 2) % 2 === 0;
    if (isWingsUp) {
      drawColorPicture(BIRD_WINGS_UP, palette, x, y, 1);
    } else {
      drawColorPicture(BIRD_WINGS_DOWN, palette, x, y, 1);
    }
  }
}

// True on a dry day with no storm, when the butterflies and the gulls fly.
export function isFlyingWeather(sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || look.snow > 0 || isTooStormyToBeOut()) {
    return false;
  }
  return true;
}

// Gulls over the summer sea: white with dark wing tips. They glide in wide, slow circles low over the
// water, under the clock, and flap now and then. One character per fine pixel: w is white and k a dark wing tip.
const GULL_COLORS = { white: "#f4f4f0", tip: "#3a3a40" };

// prettier-ignore
const GULL_GLIDING = [
  "kww.wwk",
  "...w...",
];

// prettier-ignore
const GULL_FLAPPING = [
  "k.....k",
  ".ww.ww.",
  "...w...",
];

const GULLS = [
  { middleX: 110, middleY: 90, width: 40, height: 3, speed: 0.12, start: 0 },
  { middleX: 150, middleY: 93, width: 30, height: 2, speed: 0.15, start: 2.5 },
  { middleX: 230, middleY: 87, width: 50, height: 3, speed: 0.1, start: 5 },
];

export function drawGulls(time, sky) {
  if (!isFlyingWeather(sky)) {
    return;
  }
  const colors = tintColors(GULL_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = { w: colors.white, k: colors.tip };
  GULLS.forEach((gull, i) => {
    const angle = time * gull.speed + gull.start;
    const x = toFinePixel(gull.middleX + Math.cos(angle) * gull.width);
    const y = toFinePixel(gull.middleY + Math.sin(angle) * gull.height);
    // Each gull flaps for a short while every few seconds.
    const isFlapping = (time + i * 1.7) % 5 < 1 && Math.floor(time * 6) % 2 === 0;
    let rows = GULL_GLIDING;
    if (isFlapping) {
      rows = GULL_FLAPPING;
    }
    drawColorPicture(rows, palette, x, y, FINE_PIXEL);
  });
}
