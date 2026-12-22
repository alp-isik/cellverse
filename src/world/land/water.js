// Water: the water bands, the drifting shine and the reflection of the sun or moon, and the water in
// front of the far shore, by the kind of water the shown place has (see getWaterKind in place/land.js).
// The lake scenes (spring, the summer lake, autumn, the winter lake and the park) use it, so each one
// fits the land of the place:
// - lake: water from the horizon to the shore at y 140.
// - sea: the same, in the colors of the sea, with white caps, and rocks and seaweed along the shore.
// - river: fields from the horizon down to the far bank (see far-fields.js), then the river, which
//   flows to the right.
// - none: fields from the horizon down to the ground in front.
// While the land is not known, the scenes show the lake.

import { FINE_PIXEL, HORIZON_Y, WIDTH, WORLD_HEIGHT, ctx, toFinePixel } from "../drawing/canvas.js";
import { pseudoRandom } from "../../core/math.js";
import { drawBands } from "../drawing/shapes.js";
import { drawFarFields, getHazyFieldColor } from "./far-fields.js";
import { drawRainRings } from "../weather/rain.js";

// The rocks and the seaweed of a sea shore, the same in every season. A season with snow puts snow on
// the rocks with seaRockSnow.
export const SEA_SHORE_COLORS = {
  seaRock: "#7c7a76",
  seaRockLight: "#a8a59e",
  seaRockShade: "#4e4c4a",
  seaweed: "#4c5226",
  seaFoam: "#eef4f6",
};

// Water bands from the horizon down to bandsBottomY, as in the scene, and then the last band
// on down to the bottom edge. In a join the ground can start lower than in the season itself,
// so the water must go on below it.
export function drawWaterDownToBottom(waterColors, bandsBottomY, fromX, toX) {
  drawBands(waterColors, HORIZON_Y, bandsBottomY, fromX, toX);
  ctx.fillStyle = waterColors[waterColors.length - 1];
  ctx.fillRect(fromX, bandsBottomY, toX - fromX, WORLD_HEIGHT - bandsBottomY);
}

// A lake between the far shore and the ground in front. Short light lines drift on the water,
// and the sun or moon shines on it. shines come from makeRandomPoints. bottomY is in grid steps.
export function drawLake(waterColors, shineColor, shines, time, sky, bottomY) {
  drawBands(waterColors, HORIZON_Y, bottomY);

  ctx.fillStyle = shineColor;
  shines.forEach((shine, i) => {
    const drift = Math.round(Math.sin(time * 0.6 + i) * 2);
    ctx.fillRect(shine.x + drift, shine.y, shine.length, 1);
  });

  drawReflection(sky, HORIZON_Y, bottomY, time);
  drawRainRings(HORIZON_Y, bottomY, time, sky);
}

// The sun or moon shines on water: a column of lines that gets thinner toward the viewer.
// sky holds the sky colors and the position of the sun or moon.
// fromX and toX keep the lines inside the water of this scene, so they never reach over the land
// of the strip next to it. A join draws its own lines (see joins.js).
export function drawReflection(sky, topY, bottomY, time, fromX = 0, toX = WIDTH) {
  // Under a full cloud cover, the sun or moon is hidden, so it has no reflection (see weather-in-scene.js).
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

// The kind of water of the shown place: "sea", "lake", "river", "none", or null while it is not known.
// frame-loop.js sets it in each frame.
let placeWaterKind = null;

export function setPlaceWaterKind(kind) {
  placeWaterKind = kind;
}

// The kind the scenes draw: the kind of the place, or the lake while it is not known.
export function getShownWaterKind() {
  if (placeWaterKind === null) {
    return "lake";
  }
  return placeWaterKind;
}

// True when the shown scene has water in front of the far shore, so ducks and fish fit there, and
// the sun and moon shine on it.
export function hasWaterInFront() {
  if (getShownWaterKind() === "none") {
    return false;
  }
  return true;
}

// True when open water reaches the far shore at the horizon: by a lake or the sea. Then a boat or a
// ferry can sail along the far shore. A river has fields behind it, and no water has none.
export function hasWaterToTheHorizon() {
  const kind = getShownWaterKind();
  if (kind === "lake" || kind === "sea") {
    return true;
  }
  return false;
}

// The color of the slim line under the far forest (see drawShoreLine in far-forest.js). By a lake or the
// sea it is the shore: lakeShoreColor. Over fields there is no shore, so it takes the color of the far
// fields in the haze, and the forest stands on the fields.
export function getFarShoreColor(colors, lakeShoreColor) {
  if (hasWaterToTheHorizon() || colors.farFields === undefined) {
    return lakeShoreColor;
  }
  return getHazyFieldColor(colors);
}

// The far bank of the river, in grid steps. The river is about 14 steps wide, from here down to the
// shore at y 140.
const RIVER_TOP_Y = 126;

function getRiverTopY(x) {
  return RIVER_TOP_Y + toFinePixel(Math.sin(x * 0.025 + 2) * 1.5);
}

// The y where the water starts at x in a scene: the horizon by a lake or the sea, the far bank by a
// river. With no water, the fields go down to the ground in front, so it is groundTopY.
export function getWaterTopY(x, groundTopY) {
  const kind = getShownWaterKind();
  if (kind === "river") {
    return getRiverTopY(x);
  }
  if (kind === "none") {
    return groundTopY;
  }
  return HORIZON_Y;
}

// The top of the water's color bands: the horizon, or just above the river's far bank, which goes up
// and down a bit.
export function getWaterBandTopY() {
  if (getShownWaterKind() === "river") {
    return RIVER_TOP_Y - 2;
  }
  return HORIZON_Y;
}

// The highest y where a fish jumps, in water that is still far enough from the bank.
export function getFishTopY() {
  if (getShownWaterKind() === "river") {
    return RIVER_TOP_Y + 3;
  }
  return HORIZON_Y + 10;
}

// The water colors of the scene: the sea has its own, the lake and the river use the lake colors.
export function getPlaceWaterColors(colors) {
  if (getShownWaterKind() === "sea") {
    return colors.sea;
  }
  return colors.lake;
}

// The water in every frame. shines are the lake's drifting light lines (see drawLake). bottomY is
// where the ground in front covers the water. With no water, it draws nothing: the fields are in the
// cached land.
export function drawPlaceWater(colors, shines, time, sky, bottomY) {
  const kind = getShownWaterKind();
  if (kind === "lake") {
    drawLake(colors.lake, colors.lakeShine, shines, time, sky, bottomY);
  } else if (kind === "sea") {
    drawSea(colors, shines, time, sky, bottomY);
  } else if (kind === "river") {
    drawRiver(colors, time, sky, bottomY);
  }
}

// How many white caps the sea has at a time, and how long one lasts, in seconds.
const WHITE_CAP_COUNT = 14;
const WHITE_CAP_SECONDS = 5;

// The sea: like the lake in its own colors, with small white caps that come and go. A cap nearer to
// us is longer.
export function drawSea(colors, shines, time, sky, bottomY) {
  drawLake(colors.sea, colors.seaShine, shines, time, sky, bottomY);
  ctx.fillStyle = colors.seaFoam;
  for (let cap = 0; cap < WHITE_CAP_COUNT; cap++) {
    // Each cap shows for a third of its time, then comes back at a new place.
    const age = time / WHITE_CAP_SECONDS + pseudoRandom(cap, 61);
    if (age % 1 > 0.33) {
      continue;
    }
    const round = Math.floor(age);
    const x = toFinePixel(pseudoRandom(cap + round * 31, 62) * WIDTH);
    const y = toFinePixel(
      HORIZON_Y + 4 + pseudoRandom(cap + round * 31, 63) * (bottomY - HORIZON_Y - 12),
    );
    const length = FINE_PIXEL + toFinePixel((y - HORIZON_Y) / 12);
    ctx.fillRect(x, y, length, FINE_PIXEL);
  }
}

// How many light lines float on the river, and how fast it flows to the right, in grid steps a second.
const RIVER_SHINE_COUNT = 16;
const RIVER_FLOW_SPEED = 3;

// The river, from the far bank down: the lake colors in bands, light lines that float to the right
// with the current, the sun or moon on the water and the rain rings. The fields of the cached land
// cover the water above the far bank.
function drawRiver(colors, time, sky, bottomY) {
  drawBands(colors.lake, getWaterBandTopY(), bottomY);
  ctx.fillStyle = colors.lakeShine;
  for (let shine = 0; shine < RIVER_SHINE_COUNT; shine++) {
    const y = toFinePixel(RIVER_TOP_Y + 2 + pseudoRandom(shine, 64) * (bottomY - RIVER_TOP_Y - 8));
    const startX = pseudoRandom(shine, 65) * (WIDTH + 20);
    const x = toFinePixel(((startX + time * RIVER_FLOW_SPEED) % (WIDTH + 20)) - 10);
    // Nearer lines are a bit longer.
    ctx.fillRect(x, y, 1 + toFinePixel((y - RIVER_TOP_Y) / 6), FINE_PIXEL);
  }
  drawReflection(sky, RIVER_TOP_Y, bottomY, time);
  drawRainRings(RIVER_TOP_Y, bottomY, time, sky);
}

// The fields of the place in a scene's own cached land, for a river or no water. getGroundTopY gives
// the ground in front of the scene.
export function drawFieldsOfPlace(colors, getGroundTopY) {
  const kind = getShownWaterKind();
  if (kind !== "river" && kind !== "none") {
    return;
  }
  drawFarFields(colors, 0, WIDTH, (x) => getWaterTopY(x, getGroundTopY(x)), getGroundTopY);
}

// The rocks and the seaweed along a sea shore, on the edge of the ground in front (getGroundTopY).
// getWaterTopY gives where the water starts: in a join next to land with no water, the rocks stop
// where the water ends. The light comes from the left.
export function drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY = () => HORIZON_Y) {
  if (getShownWaterKind() !== "sea") {
    return;
  }
  for (let x = Math.floor(fromX); x < toX; x += 1) {
    const groundY = getGroundTopY(x);
    if (groundY - getWaterTopY(x) < 4) {
      continue;
    }
    // Seaweed lies along the water's edge in most places.
    if (pseudoRandom(x, 67) < 0.7) {
      ctx.fillStyle = colors.seaweed;
      ctx.fillRect(x, groundY - FINE_PIXEL, 1, FINE_PIXEL);
    }
    // pseudoRandom picks where a rock lies, and how big, the same in every frame.
    if (pseudoRandom(x, 68) > 0.16) {
      continue;
    }
    const width = 1.5 + toFinePixel(pseudoRandom(x, 69) * 2.5);
    const height = 1 + toFinePixel(pseudoRandom(x, 70) * 1.5);
    const topY = groundY + 1 - height;
    ctx.fillStyle = colors.seaRock;
    ctx.fillRect(x, topY, width, height);
    ctx.fillStyle = colors.seaRockLight;
    ctx.fillRect(x, topY, width - FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, topY, FINE_PIXEL, height - FINE_PIXEL);
    ctx.fillStyle = colors.seaRockShade;
    ctx.fillRect(x + width - FINE_PIXEL, topY + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
    if (colors.seaRockSnow !== undefined) {
      ctx.fillStyle = colors.seaRockSnow;
      ctx.fillRect(x + FINE_PIXEL, topY - FINE_PIXEL, width - 2 * FINE_PIXEL, FINE_PIXEL);
    }
  }
}
