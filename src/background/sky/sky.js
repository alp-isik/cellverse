// The sky for every season: colors for each time of day, sun, moon, stars, clouds and birds.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, getCachedCanvas, toFinePixel } from "../drawing/canvas.js";
import { mixColorSets, tintColors } from "../drawing/colors.js";
import { makeRandomPoints, pseudoRandom } from "../drawing/math.js";
import { drawBands, drawCircle, drawColorPicture } from "../drawing/shapes.js";
import { GOLDEN_HOURS, TWILIGHT_HOURS, getHalfDayHours, getHoursFromNoon, getSunHeight, getTimeOfDay } from "./sun.js";
import { getWindStrength } from "../weather/wind.js";
import { getWeatherLook } from "../weather/weather.js";
import { MOON_RADIUS } from "./moon.js";

// tint and tintAmount color the ground: dark blue at night, warm at dusk.
// starBrightness goes from 0 (no stars) to 1 (all stars).
const SKY_COLORS = {
  dawn: {
    bands: ["#4a5a9c", "#6a6fae", "#8e7fb8", "#b48dba", "#d79bb4", "#f0aaa8", "#f9bf9f", "#fdd4a0"],
    sun: "#fff0b0",
    sunGlow: "#ffe0a8",
    cloud: "#f7c4c0",
    cloudLight: "#ffe6e0",
    cloudShadow: "#d79bb4",
    reflection: "#fff0c8",
    bird: "#3a2a45",
    tint: "#ff9ab0",
    tintAmount: 0.2,
    starBrightness: 0,
  },
  day: {
    bands: ["#2f6fd0", "#3a7cd8", "#4689de", "#5396e3", "#62a3e8", "#74b0ec", "#88bdef", "#9ecaf2"],
    sun: "#fff6c8",
    sunGlow: "#d8eefc",
    cloud: "#f2f7fd",
    cloudLight: "#ffffff",
    cloudShadow: "#c9dcf0",
    reflection: "#e8f6ff",
    bird: "#33333d",
    tint: "#ffffff",
    tintAmount: 0,
    starBrightness: 0,
  },
  dusk: {
    bands: ["#2b1b4a", "#3d2260", "#5a2a6e", "#7f3370", "#a8426c", "#d05a63", "#ee7d5a", "#f9a65a"],
    sun: "#ffd27a",
    sunGlow: "#fbb36a",
    cloud: "#c45c78",
    cloudLight: "#e8889a",
    cloudShadow: "#8e3f6e",
    reflection: "#ffcf8a",
    bird: "#2a1830",
    tint: "#8c285a",
    tintAmount: 0.4,
    starBrightness: 0,
  },
  night: {
    bands: ["#0b0b1f", "#0f1029", "#131533", "#171a3d", "#1c2047", "#212651", "#272c5b", "#2d3365"],
    // The sun is down at night. These colors are here so the dusk colors can mix into the night colors.
    sun: "#ffd27a",
    sunGlow: "#fbb36a",
    cloud: "#2f3466",
    cloudLight: "#40477e",
    cloudShadow: "#232752",
    reflection: "#c9cde8",
    bird: "#07071a",
    tint: "#0a0c28",
    tintAmount: 0.6,
    starBrightness: 1,
  },
};

const SUN_RADIUS = 24;
const SUN_GLOW_RADIUS = 30;
const STAR_COLOR = "#fff4d6";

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

// A cloud is round puffs on a flat bottom. dx is how far the puff is from the cloud's left side,
// dy is how far the bottom of the puff is above the cloud's bottom, and r is its radius.
// The puffs at the back come first in the list.
const BIG_CLOUD = [
  { dx: 20, dy: 10, r: 8 },
  { dx: 30, dy: 8, r: 6 },
  { dx: 5, dy: 0, r: 5 },
  { dx: 13, dy: 0, r: 8 },
  { dx: 24, dy: 0, r: 9 },
  { dx: 34, dy: 0, r: 6 },
  { dx: 42, dy: 0, r: 4 },
];
const SMALL_CLOUD = [
  { dx: 12, dy: 5, r: 5 },
  { dx: 4, dy: 0, r: 4 },
  { dx: 11, dy: 0, r: 6 },
  { dx: 19, dy: 0, r: 5 },
  { dx: 25, dy: 0, r: 3 },
];

// y is the bottom of the cloud.
const clouds = [
  { x: 20, y: 40, speed: 3, puffs: SMALL_CLOUD },
  { x: 140, y: 64, speed: 5, puffs: BIG_CLOUD },
  { x: 250, y: 28, speed: 2, puffs: BIG_CLOUD },
];

// The birds fly across the sky from left to right, one trip after another. Each trip brings
// a new group at its own height: often one bird, sometimes 2 or 3, sometimes a flock.
const BIRD_FLIGHT = { speed: 14, highestY: 25, lowestY: 60 };
// Room behind the first bird for the rest of a flock, in grid steps.
const FLOCK_LENGTH = 30;
// A random head start, so each page load begins with a different trip.
const birdStartDistance = Math.random() * 10000;

const stars = makeRandomPoints(60, 0, 60, 501);

// Each change from one time of day to the next fades over this many hours.
const SKY_FADE_HOURS = 1;

// The sky still has some light while the sun is less than this many degrees under the horizon (the
// civil twilight). A sun less than this many degrees over the horizon gives the warm light of dusk.
const TWILIGHT_DEGREES = 6;

// The sky near the poles, on a day with no sunrise or no sunset. It follows the real height of the sun.
// In a polar night, the sky turns toward the dawn colors around midday while the sun is less than
// TWILIGHT_DEGREES under the horizon, the more the closer it is. Under the midnight sun, the sky turns
// toward the dusk colors around midnight while the sun is low.
function getPolarSkyColors(hour, sunTimes) {
  const sunHeight = getSunHeight(hour, sunTimes);
  if (sunTimes.polar === "night") {
    const twilightShare = Math.min(1, Math.max(0, 1 + sunHeight / TWILIGHT_DEGREES));
    return mixColorSets(SKY_COLORS.night, SKY_COLORS.dawn, twilightShare);
  }
  const lowSunShare = Math.min(1, Math.max(0, 1 - sunHeight / TWILIGHT_DEGREES));
  return mixColorSets(SKY_COLORS.day, SKY_COLORS.dusk, lowSunShare);
}

// Returns the sky colors for an hour. Near a change, such as dusk to night,
// it mixes the two color sets, so the change is slow and smooth.
export function getSkyColors(hour, sunTimes) {
  if (sunTimes.polar !== null) {
    return getPolarSkyColors(hour, sunTimes);
  }
  // Counted from midday, so a sunset after midnight works too (see getHoursFromNoon in sun.js).
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const halfDay = getHalfDayHours(sunTimes);
  const changes = [
    { hoursFromNoon: -halfDay - TWILIGHT_HOURS, from: "night", to: "dawn" },
    { hoursFromNoon: -halfDay + GOLDEN_HOURS, from: "dawn", to: "day" },
    { hoursFromNoon: halfDay - GOLDEN_HOURS, from: "day", to: "dusk" },
    { hoursFromNoon: halfDay + TWILIGHT_HOURS, from: "dusk", to: "night" },
  ];

  for (const change of changes) {
    const fadeStart = change.hoursFromNoon - SKY_FADE_HOURS / 2;
    const fadeEnd = change.hoursFromNoon + SKY_FADE_HOURS / 2;
    if (hoursFromNoon >= fadeStart && hoursFromNoon < fadeEnd) {
      const amount = (hoursFromNoon - fadeStart) / SKY_FADE_HOURS;
      return mixColorSets(SKY_COLORS[change.from], SKY_COLORS[change.to], amount);
    }
  }
  return SKY_COLORS[getTimeOfDay(hour, sunTimes)];
}

export function drawSky(skyColors) {
  drawBands(skyColors.bands, 0, HORIZON_Y);
}

// A shooting star crosses the sky every SHOOTING_STAR_EVERY_SECONDS, for SHOOTING_STAR_SECONDS.
const SHOOTING_STAR_EVERY_SECONDS = 23;
const SHOOTING_STAR_SECONDS = 0.6;
const SHOOTING_STAR_LENGTH = 9;

// A short streak that falls down to the left, with a tail that fades. pseudoRandom gives each one its
// own place, the same in every frame. brightness is how dark and clear the night is (see main.js).
export function drawShootingStar(time, brightness) {
  const number = Math.floor(time / SHOOTING_STAR_EVERY_SECONDS);
  const age = (time - number * SHOOTING_STAR_EVERY_SECONDS) / SHOOTING_STAR_SECONDS;
  if (age >= 1) {
    return;
  }
  const startX = 80 + pseudoRandom(number, 81) * (WIDTH - 120);
  const startY = 8 + pseudoRandom(number, 82) * 30;
  // The head moves 30 steps down to the left during its flight.
  const headX = startX - age * 30;
  const headY = startY + age * 15;
  ctx.fillStyle = STAR_COLOR;
  for (let step = 0; step < SHOOTING_STAR_LENGTH; step++) {
    // The tail is behind the head, up to the right, and fades toward its end.
    ctx.globalAlpha = brightness * (1 - age) * (1 - step / SHOOTING_STAR_LENGTH);
    ctx.fillRect(toFinePixel(headX + step), toFinePixel(headY - step / 2), FINE_PIXEL, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}

// brightness goes from 0 (no stars) to 1, so the stars fade in at night.
export function drawStars(time, brightness) {
  ctx.globalAlpha = brightness;
  ctx.fillStyle = STAR_COLOR;
  stars.forEach((star, i) => {
    // Each star blinks at its own moment. Every third star is bigger.
    if (Math.sin(time * 2 + i) > -0.5) {
      let size = FINE_PIXEL;
      if (i % 3 === 0) {
        size = 1;
      }
      ctx.fillRect(star.x, star.y, size, size);
    }
  });
  ctx.globalAlpha = 1;
}

export function drawSun(skyColors, position) {
  ctx.fillStyle = skyColors.sunGlow;
  drawCircle(position.x, position.y, SUN_GLOW_RADIUS);
  ctx.fillStyle = skyColors.sun;
  drawCircle(position.x, position.y, SUN_RADIUS);
}

// A cloud takes hundreds of fillRect calls, so it is drawn once on a hidden canvas and copied in
// each frame. It is drawn again when the cloud colors change. x and bottomY are whole steps, so the
// copy stays sharp.
function drawCloud(skyColors, puffs, x, bottomY) {
  const cloudColors = [skyColors.cloudShadow, skyColors.cloud, skyColors.cloudLight];
  const name = "cloud " + puffs.map((puff) => `${puff.dx},${puff.dy},${puff.r}`).join(" ");
  const area = getCloudArea(puffs);
  const cloudCanvas = getCachedCanvas(name, cloudColors, () => drawCloudNow(skyColors, puffs, 0, 0), area);
  ctx.drawImage(cloudCanvas, x + area.x, bottomY + area.y, area.width, area.height);
}

// The box around a cloud drawn at x 0 with its bottom at y 0, with room for the shade and the
// streaks, in whole steps.
function getCloudArea(puffs) {
  const left = Math.min(...puffs.map((puff) => puff.dx - puff.r)) - 10;
  const right = Math.max(...puffs.map((puff) => puff.dx + puff.r)) + 12;
  const top = -Math.max(...puffs.map((puff) => puff.dy + 2 * puff.r)) - 2;
  return { x: left, y: top, width: right - left, height: 4 - top };
}

// Each puff is drawn whole before the next one: the shade a little lower and to the right,
// then the cloud color, then the light color a little higher and to the left.
// So each puff is light on the top left and dark at the bottom right, and puffs in front
// stand out from the ones behind them. Thin flat streaks finish the bottom.
function drawCloudNow(skyColors, puffs, x, bottomY) {
  puffs.forEach((puff) => {
    const centerX = x + puff.dx;
    const centerY = bottomY - puff.dy - puff.r;
    ctx.fillStyle = skyColors.cloudShadow;
    drawCircle(centerX + 1, centerY + 2, puff.r);
    ctx.fillStyle = skyColors.cloud;
    drawCircle(centerX, centerY, puff.r);
    ctx.fillStyle = skyColors.cloudLight;
    drawCircle(centerX - 1, centerY - 1, puff.r - 2);
  });

  const bottomPuffs = puffs.filter((puff) => puff.dy === 0);
  const left = x + bottomPuffs[0].dx;
  const right = x + bottomPuffs[bottomPuffs.length - 1].dx;
  ctx.fillStyle = skyColors.cloudShadow;
  ctx.fillRect(left - 2, bottomY, right - left + 4, 3 * FINE_PIXEL);
  ctx.fillStyle = skyColors.cloud;
  ctx.fillRect(left - 9, bottomY, 10, FINE_PIXEL);
  ctx.fillRect(left - 5, bottomY + FINE_PIXEL, 8, FINE_PIXEL);
  ctx.fillRect(right, bottomY - 1, 10, FINE_PIXEL);
  ctx.fillRect(right + 2, bottomY - FINE_PIXEL, 6, FINE_PIXEL);
}

// The left side of a cloud at a time. A cloud that leaves on the right comes back on the left.
// A stronger wind drifts the clouds faster (see weather/wind.js).
export function getCloudX(cloud, time) {
  const loopWidth = WIDTH + 50;
  return Math.floor((cloud.x + time * cloud.speed * getWindStrength()) % loopWidth) - 50;
}

export function drawClouds(skyColors, time) {
  clouds.forEach((cloud) => {
    drawCloud(skyColors, cloud.puffs, getCloudX(cloud, time), cloud.y);
  });
}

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

// The sun or moon shines on water: a column of lines that gets thinner toward the viewer.
// sky holds the sky colors and the position of the sun or moon.
// fromX and toX keep the lines inside the water of this scene, so they never reach over the land
// of the strip next to it. A join draws its own lines (see joins.js).
export function drawReflection(sky, topY, bottomY, time, fromX = 0, toX = WIDTH) {
  // Under a full cloud cover, the sun or moon is hidden, so it has no reflection (see weather.js).
  if (sky.colors.isLightHidden === true) {
    return;
  }
  // A thinner moon gives a fainter reflection, and a new moon none (see moon.js).
  // A join can fade the reflection already (see joins.js), so keep its fade and add this one to it.
  const startAlpha = ctx.globalAlpha;
  ctx.globalAlpha = startAlpha * sky.colors.lightStrength;
  ctx.fillStyle = sky.colors.reflection;
  for (let y = topY + 1; y < bottomY; y += 1) {
    const distance = y - topY;
    const width = Math.max(2, 28 - distance * 0.5 + Math.sin(time * 3 + y) * 4);
    const leftX = Math.max(fromX, toFinePixel(sky.lightPosition.x - width / 2));
    const rightX = Math.min(toX, toFinePixel(sky.lightPosition.x - width / 2) + toFinePixel(width));
    if (rightX > leftX) {
      ctx.fillRect(leftX, y, rightX - leftX, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = startAlpha;
}

// More clouds when it is cloudy: they drift slower and lower than the 3 clouds of a clear day.
export const WEATHER_CLOUDS = [
  { x: 80, y: 34, speed: 1.5, puffs: BIG_CLOUD },
  { x: 200, y: 52, speed: 2.5, puffs: SMALL_CLOUD },
  { x: 300, y: 44, speed: 3.5, puffs: BIG_CLOUD },
  { x: 30, y: 70, speed: 4, puffs: SMALL_CLOUD },
];

// The extra weather clouds show when at least half the sky is cloudy.
function areWeatherCloudsShown() {
  if (getWeatherLook().cloudCover >= 0.5) {
    return true;
  }
  return false;
}

export function drawWeatherClouds(skyColors, time) {
  if (!areWeatherCloudsShown()) {
    return;
  }
  WEATHER_CLOUDS.forEach((cloud) => {
    drawCloud(skyColors, cloud.puffs, getCloudX(cloud, time), cloud.y);
  });
}

// The clouds in the sky now: the 3 clouds of a clear day, and the weather clouds when they show.
function getShownClouds() {
  if (areWeatherCloudsShown()) {
    return [...clouds, ...WEATHER_CLOUDS];
  }
  return clouds;
}

// The clouds in the sky now, for their shadows (see cloud-shadows.js): { left, right, y } for each
// cloud, where left and right are the ends of its flat bottom, in grid steps.
export function getCloudBottoms(time) {
  return getShownClouds().map((cloud) => {
    const x = getCloudX(cloud, time);
    const bottomPuffs = cloud.puffs.filter((puff) => puff.dy === 0);
    return { left: x + bottomPuffs[0].dx, right: x + bottomPuffs[bottomPuffs.length - 1].dx, y: cloud.y };
  });
}

// How much of the sun or the moon the clouds cover now: 0 when no cloud is in front of it, 1 when a
// cloud covers all of it. Each cloud counts as the box around its puffs. The biggest cover counts.
function getCloudCoverOfLight(position, radius, time) {
  let biggestCover = 0;
  getShownClouds().forEach((cloud) => {
    const x = getCloudX(cloud, time);
    const left = x + Math.min(...cloud.puffs.map((puff) => puff.dx - puff.r));
    const right = x + Math.max(...cloud.puffs.map((puff) => puff.dx + puff.r));
    const top = cloud.y - Math.max(...cloud.puffs.map((puff) => puff.dy + 2 * puff.r));
    const bottom = cloud.y;
    // How much of the light's width and height the box covers, each from 0 to 1.
    const coveredWidth = Math.min(right, position.x + radius) - Math.max(left, position.x - radius);
    const coveredHeight = Math.min(bottom, position.y + radius) - Math.max(top, position.y - radius);
    if (coveredWidth <= 0 || coveredHeight <= 0) {
      return;
    }
    const cover = (coveredWidth / (2 * radius)) * (coveredHeight / (2 * radius));
    biggestCover = Math.max(biggestCover, Math.min(1, cover));
  });
  return biggestCover;
}

// A cloud in front of the sun or the moon dims its light while it passes: its reflection on the
// water gets weaker (lightStrength, see moon.js). The cloud itself is drawn over the disc.
// isSun tells if the light is the sun or the moon, for its size.
export function dimLightBehindClouds(skyColors, position, isSun, time) {
  let radius = MOON_RADIUS;
  if (isSun) {
    radius = SUN_RADIUS;
  }
  const cover = getCloudCoverOfLight(position, radius, time);
  if (cover === 0) {
    return skyColors;
  }
  return { ...skyColors, lightStrength: skyColors.lightStrength * (1 - 0.7 * cover) };
}
