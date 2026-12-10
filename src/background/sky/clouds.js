// The clouds: 3 on a clear day and more when it is cloudy. They drift with the wind, and a cloud in
// front of the sun or the moon dims its light.

import { FINE_PIXEL, WIDTH, ctx, getCachedCanvas } from "../drawing/canvas.js";
import { drawCircle } from "../drawing/shapes.js";
import { getWindStrength } from "../weather/wind.js";
import { getWeatherLook } from "../weather/weather.js";
import { MOON_RADIUS } from "./moon.js";
import { SUN_RADIUS } from "./sky-colors.js";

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

// A cloud takes hundreds of fillRect calls, so it is drawn once on a hidden canvas and copied in
// each frame. It is drawn again when the cloud colors change. x and bottomY are whole steps, so the
// copy stays sharp.
function drawCloud(skyColors, puffs, x, bottomY) {
  const cloudColors = [skyColors.cloudShadow, skyColors.cloud, skyColors.cloudLight];
  const name = "cloud " + puffs.map((puff) => `${puff.dx},${puff.dy},${puff.r}`).join(" ");
  const area = getCloudArea(puffs);
  const cloudCanvas = getCachedCanvas(
    name,
    cloudColors,
    () => drawCloudNow(skyColors, puffs, 0, 0),
    area,
  );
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
    return {
      left: x + bottomPuffs[0].dx,
      right: x + bottomPuffs[bottomPuffs.length - 1].dx,
      y: cloud.y,
    };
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
    const coveredHeight =
      Math.min(bottom, position.y + radius) - Math.max(top, position.y - radius);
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
