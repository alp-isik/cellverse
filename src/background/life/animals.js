// Little animals: ducks on the autumn lake, fireflies over the summer beach at night (and a few at the
// end of spring), a deer in the winter snow, butterflies in spring, gulls over the summer sea, a fish
// that jumps in the lakes, a squirrel in autumn, and a hare by day and a fox at night in the winter snow.
// They follow the weather and the time: in a storm they all hide, the ducks sleep at night, and the
// butterflies and the gulls fly only on dry days.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../drawing/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { drawNothing, makeModel } from "../drawing/models.js";
import { getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { getPageTime, toShownTime } from "../../core/time.js";
import { place } from "../sky/sun.js";

// From this much night (the sky's starBrightness: 0 by day, 1 at night), the day animals hide.
const NIGHT_SHARE = 0.5;

export function isNight(sky) {
  if (sky.colors.starBrightness >= NIGHT_SHARE) {
    return true;
  }
  return false;
}

// True on a dry day with no storm, when the butterflies and the gulls fly.
function isFlyingWeather(sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || look.snow > 0 || isTooStormyToBeOut()) {
    return false;
  }
  return true;
}

// The ducks' colors by day. The night tint darkens them like the rest of the scene.
const DUCK_COLORS = {
  head: "#2f6b45",
  beak: "#e8a23a",
  ring: "#f2f0e6",
  body: "#8a6a4e",
  wing: "#5e4a3a",
  ripple: "#c9dcea",
};

// One character per fine pixel: g is the green head, o the beak, r the white neck ring, b the body,
// d the darker wing and w a ripple on the water. They face left, and are mirrored when they swim right.
// prettier-ignore
const DUCK = [
  ".gg...",
  "ogg...",
  ".rbbbb",
  ".bbddb",
  "w....w",
];
// A duckling is small and brown all over.
// prettier-ignore
const DUCKLING = [
  ".b..",
  "obbb",
  "w..w",
];

// The mother duck and her 2 ducklings swim in a row, with this much room between them.
const DUCK_ROW = [
  { picture: DUCK, gap: 0 },
  { picture: DUCKLING, gap: 4.5 },
  { picture: DUCKLING, gap: 7.5 },
];
const DUCK_SPEED = 1.2;
// The row swims across the lake and comes back after this much room off the screen.
const DUCK_LOOP_ROOM = 60;

function mirrorPicture(rows) {
  return rows.map((row) => row.split("").reverse().join(""));
}

// The ducks swim to the right across the lake, at waterY (the bottom of their bodies), and bob a
// little. The row starts off the left edge and comes back after it leaves on the right.
// At night they sleep in the reeds, and in a storm they hide.
export function drawDucks(time, sky, waterY) {
  if (isNight(sky) || isTooStormyToBeOut()) {
    return;
  }
  const colors = tintColors(DUCK_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = {
    g: colors.head,
    o: colors.beak,
    r: colors.ring,
    b: colors.body,
    d: colors.wing,
    w: colors.ripple,
  };
  const loopWidth = WIDTH + DUCK_LOOP_ROOM;
  const leaderX = ((time * DUCK_SPEED) % loopWidth) - DUCK_LOOP_ROOM / 2;
  DUCK_ROW.forEach((duck, i) => {
    const rows = mirrorPicture(duck.picture);
    const x = toFinePixel(leaderX - duck.gap);
    // Each duck bobs at its own moment.
    const bob = Math.round(Math.sin(time * 2 + i * 1.3)) * FINE_PIXEL;
    const y = toFinePixel(waterY - rows.length * FINE_PIXEL + bob);
    drawColorPicture(rows, palette, x, y, FINE_PIXEL);
  });
}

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

// The deer's colors by day. The night tint darkens them like the rest of the scene.
const DEER_COLORS = {
  body: "#8a5a3a",
  back: "#6e4630",
  legs: "#5e3a26",
  belly: "#e8dcc8",
  dark: "#2a1a12",
};

// One character per fine pixel: b is the brown body, s its darker back, l the darker legs, w the light
// belly and tail, and d the dark nose, eye, ear tips and hooves. It faces left. Both pictures have the
// same height, so the hooves stay on the snow. The deer is about 1.8 m long and 1.5 m tall with its
// head up, at its place in the snow (see sizes.js).
const DEER_HEAD_UP = [
  "..d.d...................",
  "..bdb...................",
  ".bbbbb..................",
  "dbdbbb..................",
  "bbbbbb..................",
  "...bbbs.................",
  "....bbbs................",
  "....bbbbssssssssssssss..",
  "....bbbbbbbbbbbbbbbbbbww",
  "....bbbbbbbbbbbbbbbbbbbw",
  "....bbbbbbbbbbbbbbbbbbb.",
  ".....bbbbbbbbbbbbbbbbbb.",
  ".....wwwwwwwwwwwwbbbbbb.",
  ".....bb.bb.......bbb.bb.",
  ".....bl.bl.......bl..bl.",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....d..d.........d..d..",
];
const DEER_GRAZING = [
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "......ssssssssssssssss..",
  ".....sbbbbbbbbbbbbbbbbww",
  "....bbbbbbbbbbbbbbbbbbbw",
  "...bbbbbbbbbbbbbbbbbbbb.",
  "..bbb.bbbbbbbbbbbbbbbbb.",
  "..bb..wwwwwwwwwwwbbbbbb.",
  ".bb..bb.bb.......bbb.bb.",
  ".bb..bl.bl.......bl..bl.",
  "dbb..l..l.........l..l..",
  "bbbb.l..l.........l..l..",
  "dbdb.l..l.........l..l..",
  ".bb..l..l.........l..l..",
  ".....d..d.........d..d..",
];
// The deer grazes, and lifts its head for DEER_LOOK_SECONDS in every DEER_LOOP_SECONDS.
const DEER_LOOP_SECONDS = 12;
const DEER_LOOK_SECONDS = 3;
const DEER_WIDTH = DEER_HEAD_UP[0].length * FINE_PIXEL;
const DEER_HEIGHT = DEER_HEAD_UP.length * FINE_PIXEL;

// In a storm, the deer goes into the forest.
function drawDeer(x, baseY, time, sky) {
  if (isTooStormyToBeOut()) {
    return;
  }
  const colors = tintColors(DEER_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = { b: colors.body, s: colors.back, l: colors.legs, w: colors.belly, d: colors.dark };
  let rows = DEER_GRAZING;
  if (time % DEER_LOOP_SECONDS < DEER_LOOK_SECONDS) {
    rows = DEER_HEAD_UP;
  }
  drawColorPicture(rows, palette, x, baseY - DEER_HEIGHT, FINE_PIXEL);
}

// The deer as a model, so it can be dragged in the edit mode. It moves its head, so it is drawn in
// every frame. x is its left side and baseY the bottom of its hooves.
export function makeDeerModel(name, x, baseY) {
  const box = { left: x, top: baseY - DEER_HEIGHT, width: Math.ceil(DEER_WIDTH), height: Math.ceil(DEER_HEIGHT) };
  const drawEachFrame = (colors, time, sky) => drawDeer(x, baseY, time, sky);
  return makeModel(name, box, drawNothing, "front", drawEachFrame);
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

// A smooth step from 0 to 1, so a glide starts and ends slowly.
function easeInOut(share) {
  return share * share * (3 - 2 * share);
}

// Where the butterfly is, and if it rests: { x, y, isResting }. y is the foot of the body.
export function getButterflySpot(flight, flightTime, flower) {
  const spot = getFlightSpot(flight, flightTime);
  if (flower === null) {
    return { ...spot, isResting: false };
  }
  const roundTime = ((flightTime % ROUND_SECONDS) + ROUND_SECONDS) % ROUND_SECONDS;
  const restFrom = LANDING_AT + GLIDE_SECONDS;
  const restTo = restFrom + REST_SECONDS;
  if (roundTime < LANDING_AT || roundTime >= restTo + GLIDE_SECONDS) {
    return { ...spot, isResting: false };
  }
  if (roundTime >= restFrom && roundTime < restTo) {
    return { x: flower.x, y: flower.y, isResting: true };
  }
  // A glide down to the flower, or up from it.
  let share = (roundTime - LANDING_AT) / GLIDE_SECONDS;
  if (roundTime >= restTo) {
    share = 1 - (roundTime - restTo) / GLIDE_SECONDS;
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

// A fish jumps out of a lake every FISH_JUMP_SECONDS, at a new place each time, in an arc. Then a ring
// spreads on the water where it went back in. The lake is drawn first and the land after, so the shore
// covers a jump near it.
const FISH_JUMP_SECONDS = 9;
const FISH_AIR_SECONDS = 0.7;
const FISH_RING_SECONDS = 1.6;
const FISH_JUMP_WIDTH = 4;
const FISH_COLOR = "#c8d2dc";

// topY and bottomY are the part of the lake the fish jumps in. shineColor is the lake's light color.
export function drawJumpingFish(time, sky, shineColor, topY, bottomY) {
  const jump = Math.floor(time / FISH_JUMP_SECONDS);
  const secondsIntoJump = time % FISH_JUMP_SECONDS;
  const startX = 40 + pseudoRandom(jump, 95) * (WIDTH - 80);
  const waterY = toFinePixel(topY + pseudoRandom(jump, 96) * (bottomY - topY));

  if (secondsIntoJump < FISH_AIR_SECONDS) {
    const share = secondsIntoJump / FISH_AIR_SECONDS;
    const x = toFinePixel(startX + share * FISH_JUMP_WIDTH);
    const y = toFinePixel(waterY - Math.sin(share * Math.PI) * 3);
    const colors = tintColors({ fish: FISH_COLOR }, sky.colors.tint, sky.colors.tintAmount);
    ctx.fillStyle = colors.fish;
    // The fish tilts: its nose is up on the way up, and down on the way down.
    let noseY = y - FINE_PIXEL;
    if (share >= 0.5) {
      noseY = y + FINE_PIXEL;
    }
    ctx.fillRect(x, y, 1, FINE_PIXEL);
    ctx.fillRect(x + 1, noseY, FINE_PIXEL, FINE_PIXEL);
    return;
  }

  const ringSeconds = secondsIntoJump - FISH_AIR_SECONDS;
  if (ringSeconds < FISH_RING_SECONDS) {
    // A flat ring that grows and fades, where the fish went back into the water.
    const share = ringSeconds / FISH_RING_SECONDS;
    const halfWidth = toFinePixel(1 + share * 4);
    const ringX = toFinePixel(startX + FISH_JUMP_WIDTH);
    ctx.fillStyle = shineColor;
    ctx.globalAlpha = 1 - share;
    ctx.fillRect(ringX - halfWidth, waterY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(ringX + halfWidth, waterY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(ringX - halfWidth + FINE_PIXEL, waterY - FINE_PIXEL, 2 * halfWidth - FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(ringX - halfWidth + FINE_PIXEL, waterY + FINE_PIXEL, 2 * halfWidth - FINE_PIXEL, FINE_PIXEL);
    ctx.globalAlpha = 1;
  }
}

// In the winter snow, a brown hare hops across by day, and a red fox trots across at night. (A white
// mountain hare would be true to nature too, but it does not show on the snow.) Each leaves tracks.
// One character per fine pixel: w is the hare's brown fur, r the fox's red fur, d the dark ear tips
// and legs, and l the fox's light tail tip. They face left, and are mirrored to run to the right.
const SNOW_ANIMAL_COLORS = { brown: "#9a7a5a", red: "#c8642a", dark: "#2a2420", light: "#f2ead8", track: "#b8c6d8" };
// prettier-ignore
const HARE_PICTURES = [
  [
    "d.......",
    "w.......",
    "ww......",
    "dwwwwww.",
    ".wwwwwww",
    "..d...d.",
  ],
  [
    "d.........",
    "w.........",
    "ww........",
    "dwwwwwwww.",
    "..wwwwww..",
    ".d......d.",
  ],
];
// prettier-ignore
const FOX_PICTURES = [
  [
    "d..........",
    "rr.........",
    "rrrrrrrrr..",
    "..rrrrrrrrl",
    "..d.d..d.d.",
  ],
  [
    "d..........",
    "rr.........",
    "rrrrrrrrr..",
    "..rrrrrrrrl",
    "...d.d.d.d.",
  ],
];
// The bottom of their feet. A hare is about 0.5 m long and a fox about 0.9 m (see sizes.js).
const SNOW_ANIMAL_Y = 166;
// speed is in grid steps per second. Each one crosses the scene, waits off the screen until
// loopSeconds are over, and comes back.
const HARE = { pictures: HARE_PICTURES, speed: 3, loopSeconds: 160 };
const FOX = { pictures: FOX_PICTURES, speed: 4, loopSeconds: 130 };
// A hop of the hare takes this long: half of it in the air, half on the snow.
const HOP_SECONDS = 0.6;
// One pair of prints every TRACK_SPACING grid steps behind the animal.
const TRACK_SPACING = 4;
// It comes in from this far off the left edge.
const SNOW_ANIMAL_START_X = -20;

export function drawSnowAnimal(time, sky) {
  if (isTooStormyToBeOut()) {
    return;
  }
  let animal = HARE;
  if (isNight(sky)) {
    animal = FOX;
  }
  const colors = tintColors(SNOW_ANIMAL_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const secondsInLoop = time % animal.loopSeconds;
  let x = SNOW_ANIMAL_START_X + secondsInLoop * animal.speed;
  let lift = 0;
  let frame = Math.floor(time * 4) % 2;
  if (animal === HARE) {
    // The hare moves only while it is in the air, and goes up and down in an arc.
    const hop = Math.floor(secondsInLoop / HOP_SECONDS);
    const hopShare = Math.min(1, ((secondsInLoop % HOP_SECONDS) / HOP_SECONDS) * 2);
    x = SNOW_ANIMAL_START_X + (hop + hopShare) * animal.speed * HOP_SECONDS;
    lift = toFinePixel(Math.sin(hopShare * Math.PI) * 1.5);
    frame = 0;
    if (hopShare < 1) {
      frame = 1;
    }
  }

  // The tracks lie behind it, from where it came in.
  ctx.fillStyle = colors.track;
  for (let trackX = SNOW_ANIMAL_START_X; trackX < x - 4; trackX += TRACK_SPACING) {
    ctx.fillRect(toFinePixel(trackX), SNOW_ANIMAL_Y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(toFinePixel(trackX + 1), SNOW_ANIMAL_Y, FINE_PIXEL, FINE_PIXEL);
  }
  if (x > WIDTH + 20) {
    return;
  }
  const rows = mirrorPicture(animal.pictures[frame]);
  const palette = { w: colors.brown, r: colors.red, d: colors.dark, l: colors.light };
  const y = toFinePixel(SNOW_ANIMAL_Y - rows.length * FINE_PIXEL - lift);
  drawColorPicture(rows, palette, toFinePixel(x), y, FINE_PIXEL);
}

// A red squirrel in autumn: it runs along the hill between 2 birches, stops, sits up and looks around,
// and runs back. By day only, and not in the rain or a storm. One character per fine pixel: r is the
// red-brown fur, t the bushy tail, w the light belly and d the eye. It faces right, and is mirrored
// on the way back. It is about 0.4 m long with its tail (see sizes.js).
const SQUIRREL_COLORS = { fur: "#b8582a", tail: "#c8703a", belly: "#f0dcc0", eye: "#1a120c" };
// prettier-ignore
const SQUIRREL_RUNNING = [
  [
    "tt......",
    "t...rrd.",
    "t.rrrrrr",
    ".rr..r..",
  ],
  [
    "tt......",
    "t...rrd.",
    "trrrrrrr",
    "..r..rr.",
  ],
];
// prettier-ignore
const SQUIRREL_SITTING = [
  "tt..rr.",
  "t..rrdr",
  "tt.rw..",
  ".t.rw..",
  ".ttrr..",
];
// The way it runs, in grid steps, and the bottom of its feet. It runs, sits, runs back and sits.
const SQUIRREL_WAY = { fromX: 66, toX: 96, groundY: 171 };
const SQUIRREL_RUN_SECONDS = 2.5;
const SQUIRREL_SIT_SECONDS = 4;

export function drawSquirrel(time, sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || isTooStormyToBeOut()) {
    return;
  }
  const loopSeconds = 2 * (SQUIRREL_RUN_SECONDS + SQUIRREL_SIT_SECONDS);
  const secondsInLoop = time % loopSeconds;
  const wayLength = SQUIRREL_WAY.toX - SQUIRREL_WAY.fromX;
  // Where it is on its way (0 at the start, 1 at the end), which way it faces, and if it runs.
  let share = 0;
  let isGoingRight = true;
  let isRunning = false;
  if (secondsInLoop < SQUIRREL_RUN_SECONDS) {
    share = secondsInLoop / SQUIRREL_RUN_SECONDS;
    isRunning = true;
  } else if (secondsInLoop < SQUIRREL_RUN_SECONDS + SQUIRREL_SIT_SECONDS) {
    share = 1;
  } else if (secondsInLoop < 2 * SQUIRREL_RUN_SECONDS + SQUIRREL_SIT_SECONDS) {
    share = 1 - (secondsInLoop - SQUIRREL_RUN_SECONDS - SQUIRREL_SIT_SECONDS) / SQUIRREL_RUN_SECONDS;
    isGoingRight = false;
    isRunning = true;
  } else {
    isGoingRight = false;
  }

  let rows = SQUIRREL_SITTING;
  if (isRunning) {
    rows = SQUIRREL_RUNNING[Math.floor(time * 8) % 2];
  }
  if (!isGoingRight) {
    rows = mirrorPicture(rows);
  }
  const colors = tintColors(SQUIRREL_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = { r: colors.fur, t: colors.tail, w: colors.belly, d: colors.eye };
  const x = toFinePixel(SQUIRREL_WAY.fromX + share * wayLength);
  const y = toFinePixel(SQUIRREL_WAY.groundY - rows.length * FINE_PIXEL);
  drawColorPicture(rows, palette, x, y, FINE_PIXEL);
}
