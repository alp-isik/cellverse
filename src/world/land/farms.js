// How a farm in the fields looks at the shown place: its style by the same rule as the buildings (see
// place-style.js), the size of its pictures for its row of fields, and its colors at this time of day.
// The pictures and the colors of each style are in farm-pictures.js (made by tools/farms/).
// The fields themselves are in land/far-fields.js.

import { FINE_PIXEL, drawNightLight, toFinePixel } from "../drawing/canvas.js";
import { mixColors, tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../../core/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { place } from "../../place/place.js";
import { FARM_PICTURES, FARM_STYLES } from "./farm-pictures.js";
import { pickPlaceStyle } from "../../place/place-style.js";

// Which farm style a place gets, by its city, country or region, like the buildings.
const FARM_STYLE_TABLE = {
  cities: {},
  countries: {},
  regions: {
    nordic: "nordic",
    "western-europe": "western",
    "southern-europe": "southern",
    "middle-east": "southern",
    "eastern-europe": "eastern",
    "east-asia": "eastAsian",
    "north-america": "american",
  },
  general: "general",
};

// The size of the pictures for a row of fields, by how many grid steps one meter is at the row (see
// sizes.js). Each picture is drawn for the scale of one row, so a row picks the size made for the
// nearest scale. A row further away than the tiny size has no farms: they are too small to see.
const FARM_SIZES = [
  { name: "large", fromStepsPerMeter: 1 },
  { name: "medium", fromStepsPerMeter: 0.6 },
  { name: "small", fromStepsPerMeter: 0.45 },
  { name: "tiny", fromStepsPerMeter: 0.3 },
];

// The gap between the house and the barn, in fine pixels.
const HOUSE_BARN_GAP = 2;
// About this share of the farms has a barn.
const BARN_SHARE = 0.7;
// The windows of the farms glow at night in this warm light. It is not in the colors of the scene, so
// it stays bright (like WINDOW_LIGHT_COLOR of the cabin).
const FARM_WINDOW_LIGHT = "#ffd27a";

// The name of the farm style of the shown place, a key of FARM_STYLES.
export function getFarmStyleName() {
  return pickPlaceStyle(FARM_STYLE_TABLE, place.city);
}

// The size name of the farm pictures for a row with this many grid steps per meter, or null when the
// row is too far away for farms.
export function getFarmSizeName(stepsPerMeter) {
  for (const size of FARM_SIZES) {
    if (stepsPerMeter >= size.fromStepsPerMeter) {
      return size.name;
    }
  }
  return null;
}

// The width of the widest farm of a size, in grid steps: the house, the barn and the silo, with the gaps.
export function getFarmWidth(sizeName) {
  const pictures = FARM_PICTURES[sizeName];
  const cells =
    pictures.house[0].length +
    HOUSE_BARN_GAP +
    pictures.barn[0].length +
    1 +
    pictures.silo[0].length;
  return cells * FINE_PIXEL;
}

// The look of the farm at worldX, the same every time: { walls } (one of the style's house walls) and
// hasBarn. The seeds are far from the ones that place the farms in far-fields.js (110 and up): with the
// same seed, every farm got the first wall color, because a farm stands only where that number is tiny.
export function getFarmLook(worldX) {
  const style = FARM_STYLES[getFarmStyleName()];
  return {
    walls: style.houseWalls[Math.floor(pseudoRandom(worldX, 501) * style.houseWalls.length)],
    hasBarn: pseudoRandom(worldX, 502) < BARN_SHARE,
  };
}

// Draws the buildings of one farm with their left edge at leftX and their foundation on groundY: the
// house, and in most farms the barn to its right, and a silo next to the barn where the style has one.
// worldX picks the look (see getFarmLook). sceneColors are the colors of the scene, with its sky tint,
// and haze how much the far rows mix toward the haze at the horizon.
export function drawFarmBuildings(sceneColors, haze, worldX, leftX, groundY, sizeName) {
  const style = FARM_STYLES[getFarmStyleName()];
  const pictures = FARM_PICTURES[sizeName];
  const look = getFarmLook(worldX);
  const houseRoles = { ...style.house, ...look.walls };
  if (!style.hasShutters) {
    houseRoles.G = houseRoles.W;
  }
  let x = toFinePixel(leftX);
  x = drawFarmPicture(pictures.house, houseRoles, sceneColors, haze, x, groundY);
  if (!look.hasBarn) {
    return;
  }
  x = drawFarmPicture(
    pictures[style.barnKind],
    style.barn,
    sceneColors,
    haze,
    x + HOUSE_BARN_GAP * FINE_PIXEL,
    groundY,
  );
  if (style.silo !== null) {
    drawFarmPicture(pictures.silo, style.silo, sceneColors, haze, x + FINE_PIXEL, groundY);
  }
}

// Draws one picture with its lowest row on groundY, in the colors of its roles at this time of day.
// In a cache, the lit windows go in the night lights (see drawNightLight in canvas.js).
// Returns the x of its right edge.
function drawFarmPicture(rows, roles, sceneColors, haze, leftX, groundY) {
  const topY = groundY - rows.length * FINE_PIXEL;
  drawColorPicture(rows, makeFarmPalette(roles, sceneColors, haze), leftX, topY, FINE_PIXEL);
  if (roles.w !== undefined) {
    drawNightLight(() => drawColorPicture(rows, { w: FARM_WINDOW_LIGHT }, leftX, topY, FINE_PIXEL));
  }
  return leftX + rows[0].length * FINE_PIXEL;
}

// The colors of the roles for the scene: tinted for dawn, dusk or night like the scene, mixed toward
// the haze, snow on the roof in a snowy winter (the eaves stay dark), and the windows glowing at night.
function makeFarmPalette(roles, sceneColors, haze) {
  const tinted = tintColors(roles, sceneColors.skyTint, sceneColors.skyTintAmount);
  const palette = {};
  for (const role of Object.keys(tinted)) {
    palette[role] = mixColors(tinted[role], sceneColors.farFieldHaze, haze);
  }
  if (sceneColors.farmRoofSnow !== undefined && palette.R !== undefined) {
    const snow = mixColors(sceneColors.farmRoofSnow, sceneColors.farFieldHaze, haze);
    palette.Q = snow;
    palette.R = snow;
  }
  if (palette.w !== undefined) {
    let nightShare = 0;
    if (sceneColors.nightShare !== undefined) {
      nightShare = sceneColors.nightShare;
    }
    palette.w = mixColors(palette.w, FARM_WINDOW_LIGHT, nightShare);
  }
  return palette;
}
