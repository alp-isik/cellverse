// The insects: fireflies over the summer beach or meadow at night (and a few at the end of spring), and
// butterflies over the meadow on dry days.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { easeInOut, pseudoRandom, wrap } from "../drawing/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { getPageTime, toShownTime } from "../../core/time.js";
import { place } from "../../place/place.js";
import { isFlyingWeather } from "./birds.js";

// True to nature: the common glow-worm of Europe lives up to about central Finland, and glows from
// May to September, mostly in July, on dry nights. So the fireflies show in summer, a few at the end
// of spring (May, or November south of the equator), and none near the poles.
export const SUMMER_FIREFLY_COUNT = 14;

export const LATE_SPRING_FIREFLY_COUNT = 4;

const FIREFLY_MAX_LATITUDE = 64;

const FIREFLY_COLOR = "#e9ff86";

// The fireflies float over the beach or the meadow, between these heights.
const FIREFLY_TOP_Y = 146;

const FIREFLY_BOTTOM_Y = 172;

// True where fireflies live: not too near the poles.
export function isFireflyPlace(latitude) {
  if (Math.abs(latitude) > FIREFLY_MAX_LATITUDE) {
    return false;
  }
  return true;
}

// True in the last month of spring at the place: May in the north, November in the south.
// getMonth() counts from 0, so 4 is May and 10 is November.
export function isLateSpring() {
  const month = toShownTime(getPageTime()).getMonth();
  let lateSpringMonth = 4;
  if (place.latitude < 0) {
    lateSpringMonth = 10;
  }
  if (month === lateSpringMonth) {
    return true;
  }
  return false;
}

// At night, fireflies float slowly over the ground and blink. count is how many. darkness goes from
// 0 (day) to 1 (night). In rain, snow and storms they stay hidden. pseudoRandom gives each one its
// own path and blink.
export function drawFireflies(time, darkness, count) {
  const look = getWeatherLook();
  if (darkness <= 0 || look.rain > 0 || look.snow > 0 || isTooStormyToBeOut()) {
    return;
  }
  if (!isFireflyPlace(place.latitude)) {
    return;
  }
  ctx.fillStyle = FIREFLY_COLOR;
  for (let i = 0; i < count; i++) {
    const homeX = pseudoRandom(i, 61) * WIDTH;
    const homeY = FIREFLY_TOP_Y + pseudoRandom(i, 62) * (FIREFLY_BOTTOM_Y - FIREFLY_TOP_Y);
    const x = toFinePixel(homeX + Math.sin(time * 0.4 + i * 2.1) * 6);
    const y = toFinePixel(homeY + Math.sin(time * 0.7 + i * 1.7) * 3);
    // Each one glows for a while, then goes dark, at its own moment.
    const glow = Math.max(0, Math.sin(time * 1.3 + pseudoRandom(i, 63) * 6.3));
    if (glow <= 0) {
      continue;
    }
    // A faint halo, and the bright middle.
    ctx.globalAlpha = glow * darkness * 0.3;
    ctx.fillRect(x - FINE_PIXEL, y - FINE_PIXEL, 3 * FINE_PIXEL, 3 * FINE_PIXEL);
    ctx.globalAlpha = glow * darkness;
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}

// Butterflies over the meadow, on dry days: real kinds in their own colors, each on its own path.
// The wings beat open, half and closed, and the body bobs with them. Now and then a butterfly lands
// on a flower near its path, rests there and opens and closes its wings slowly, then flies on.
// Each kind: w the top of the wings, t the wing tips or edges, s the spots, u the underside (seen
// when the wings are closed) and b the body.
const BUTTERFLY_KINDS = {
  // Lemon yellow, with a small orange dot. Among the first butterflies of spring.
  brimstone: { w: "#f2df48", t: "#e2c63a", s: "#e0782a", u: "#dce08a", b: "#3a3428" },
  // White, with black tips and spots, and a pale yellow underside.
  smallWhite: { w: "#f6f4ea", t: "#2c2c2c", s: "#3a3a3a", u: "#e4e6c4", b: "#3a3a3a" },
  // Sky blue, with a white edge and a grey-brown underside.
  commonBlue: { w: "#6f8fe8", t: "#f2f2f2", s: "#4a5eb0", u: "#c4bcb0", b: "#2e3040" },
  // Red-brown, with a blue eye spot and a near-black underside.
  peacock: { w: "#a8342a", t: "#3a2a26", s: "#4a7ad8", u: "#2e2622", b: "#2a2420" },
  // Orange, with black and yellow patches and a brown underside.
  smallTortoiseshell: { w: "#e0702a", t: "#2a2420", s: "#f0d84a", u: "#5a4630", b: "#2a2420" },
  // Shining blue, with black edges and a brown underside. Tropical.
  morpho: { w: "#2f8cf0", t: "#16181c", s: "#8cd0ff", u: "#7a5a3a", b: "#1c1c1c" },
  // Lemon yellow all over. Tropical.
  sulphur: { w: "#f6e24a", t: "#dcbc30", s: "#f6e24a", u: "#e8da6a", b: "#3a3428" },
  // Bright orange, with a dark edge. Tropical.
  julia: { w: "#f08a22", t: "#3a2418", s: "#f08a22", u: "#e0a050", b: "#2a1c14" },
};

// One character per fine pixel, top to bottom. bodyColumn is the column of the body, so each picture
// stands on the same spot.
// prettier-ignore
const BUTTERFLY_OPEN = {
  rows: [
    "tw.b.wt",
    "wwwbwww",
    ".wsbsw.",
    "..w.w..",
  ],
  bodyColumn: 3,
};

// prettier-ignore
const BUTTERFLY_HALF = {
  rows: [
    ".t.t.",
    ".wbw.",
    ".sbs.",
    "..b..",
  ],
  bodyColumn: 2,
};

// prettier-ignore
const BUTTERFLY_CLOSED = {
  rows: [
    ".u.",
    "uu.",
    "uub",
    "..b",
  ],
  bodyColumn: 2,
};

// One wing beat, about 3 a second.
const WING_BEAT = [BUTTERFLY_OPEN, BUTTERFLY_HALF, BUTTERFLY_CLOSED, BUTTERFLY_HALF];

const WING_FRAMES_PER_SECOND = 12;

const BUTTERFLY_FLIGHTS = [
  { middleX: 160, width: 70, middleY: 157, speed: 0.35, start: 0 },
  { middleX: 70, width: 40, middleY: 163, speed: 0.27, start: 5 },
  { middleX: 250, width: 45, middleY: 161, speed: 0.31, start: 10 },
];

// Each flight runs in rounds of this many seconds. In each round a butterfly with a flower near its
// path lands on it: a glide down, a rest, a glide back up into its path.
const ROUND_SECONDS = 16;

const LANDING_AT = 9;

const GLIDE_SECONDS = 1;

const REST_SECONDS = 4;

const REST_FROM = LANDING_AT + GLIDE_SECONDS;

const REST_TO = REST_FROM + REST_SECONDS;

// The flowers a butterfly may land on: within this many steps of the middle of its path, on the
// meadow above the walk path.
const FLOWER_REACH = 30;

const FLOWER_LOWEST_Y = 170;

// Where a flight is at flightTime when it does not rest: a sway across its path, and up and down.
function getFlightSpot(flight, flightTime) {
  return {
    x: flight.middleX + Math.sin(flightTime * flight.speed) * flight.width,
    y: flight.middleY + Math.sin(flightTime * 1.3) * 6 + Math.sin(flightTime * 0.7) * 4,
  };
}

// The flower nearest the middle of the flight's path, or null when none is near.
export function getRestFlower(flight, flowers) {
  let nearest = null;
  let nearestDistance = FLOWER_REACH;
  for (const flower of flowers) {
    const distance = Math.abs(flower.x - flight.middleX);
    if (flower.y <= FLOWER_LOWEST_Y && distance <= nearestDistance) {
      nearest = flower;
      nearestDistance = distance;
    }
  }
  return nearest;
}

// Where the butterfly is, and if it rests: { x, y, isResting }. y is the foot of the body.
export function getButterflySpot(flight, flightTime, flower) {
  const spot = getFlightSpot(flight, flightTime);
  const roundTime = wrap(flightTime, ROUND_SECONDS);
  if (flower === null || roundTime < LANDING_AT || roundTime >= REST_TO + GLIDE_SECONDS) {
    return { ...spot, isResting: false };
  }
  if (roundTime >= REST_FROM && roundTime < REST_TO) {
    return { x: flower.x, y: flower.y, isResting: true };
  }
  // A glide down to the flower, or up from it. The glide starts and ends slowly.
  let share = (roundTime - LANDING_AT) / GLIDE_SECONDS;
  if (roundTime >= REST_TO) {
    share = 1 - (roundTime - REST_TO) / GLIDE_SECONDS;
  }
  const amount = easeInOut(share);
  return {
    x: spot.x + (flower.x - spot.x) * amount,
    y: spot.y + (flower.y - spot.y) * amount,
    isResting: false,
  };
}

// kindNames are the butterflies of the scene, one for each flight (keys of BUTTERFLY_KINDS). flowers
// are the flower points of the scene's meadow, if it has any, so the butterflies can land on them.
export function drawButterflies(kindNames, time, sky, flowers = []) {
  if (!isFlyingWeather(sky)) {
    return;
  }
  BUTTERFLY_FLIGHTS.forEach((flight, i) => {
    const kind = BUTTERFLY_KINDS[kindNames[i % kindNames.length]];
    const palette = tintColors(kind, sky.colors.tint, sky.colors.tintAmount);
    const flightTime = time + flight.start;
    const spot = getButterflySpot(flight, flightTime, getRestFlower(flight, flowers));
    let picture = WING_BEAT[Math.floor(flightTime * WING_FRAMES_PER_SECOND) % WING_BEAT.length];
    let bob = 0;
    if (spot.isResting) {
      // At rest the wings open and close slowly, to warm up in the sun.
      picture = Math.sin(flightTime * 1.5) > 0.3 ? BUTTERFLY_CLOSED : BUTTERFLY_OPEN;
    } else if (picture === BUTTERFLY_CLOSED) {
      // The wings push down to close, so the body goes up a fine pixel.
      bob = FINE_PIXEL;
    }
    const left = toFinePixel(spot.x) - picture.bodyColumn * FINE_PIXEL;
    const top = toFinePixel(spot.y) - picture.rows.length * FINE_PIXEL - bob;
    drawColorPicture(picture.rows, palette, left, top, FINE_PIXEL);
  });
}
