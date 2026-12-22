// The skyline of a big city: buildings along the far shore, in front of the far forest, with windows
// that light up at night, and street lights along the shore. It shows while the page shows a big
// city: the start place, the visitor's own place or a searched city (see showSkylineForCity). A few
// famous places also get their landmark, also a small place like a town in Cappadocia.
// Every place looks like itself: the buildings come from the style of the place (see
// building-styles.js), drawn in fine pixels like the landmarks (building-pictures.js).
// The buildings stand at places in the world (worldOffsetX), so the skyline goes on through the joins
// like the mountains. pseudoRandom gives each building its own kind, size and colors.

import {
  FINE_PIXEL,
  HORIZON_Y,
  WIDTH,
  ctx,
  drawNightLight,
  drawWithTintShare,
  setSceneVariant,
  toFinePixel,
  worldOffsetX,
} from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom } from "../../core/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { getCityKey, getCountryCode, pickPlaceStyle } from "../../place/place-style.js";
import { BUILDING_STYLES } from "./building-styles.js";
import { BUILDING_KINDS } from "./building-pictures.js";
import { LANDMARKS } from "./landmarks.js";

// A place with at least this many people counts as a big city, with a skyline.
const BIG_CITY_POPULATION = 100000;

let isSkylineShown = false;
// The landmarks the place shows, left to right: { name, landmark, x }, with x in grid steps.
let shownLandmarks = [];
// The building style of the city (see building-styles.js).
let buildingStyle = BUILDING_STYLES.general;

// True when the place shows this landmark: a key of LANDMARKS, like "Sydney Opera House".
export function isLandmarkShown(name) {
  if (shownLandmarks.some((shown) => shown.name === name)) {
    return true;
  }
  return false;
}

// True for a big city. city is an answer of findCity (see place/geocoding.js), or null for a place that
// is not known. The answer has no population for some places. Then the place counts as small.
export function isBigCity(city) {
  if (city === null || city.population === undefined) {
    return false;
  }
  if (city.population >= BIG_CITY_POPULATION) {
    return true;
  }
  return false;
}

// The landmarks of each place, by its city key (see getCityKey), left to right. A place shows the soul
// of the city: 1 landmark, 2 for a well-known city, up to 3 for a city with very much to show. The
// key has the country, so London in Canada does not get Big Ben. The full list is in docs/places.md.
export const PLACE_LANDMARKS = {
  "FR/Paris": ["Eiffel Tower"],
  "AU/Sydney": ["Sydney Opera House"],
  "NO/Oslo": ["Oslo Opera House"],
  "TR/Istanbul": ["Blue Mosque"],
  "TR/Ankara": ["Anıtkabir", "Atakule"],
  "GB/London": ["Big Ben"],
  "US/New York": ["Empire State Building"],
  "JP/Tokyo": ["Tokyo Tower"],
  "IT/Rome": ["Colosseum"],
  "DE/Berlin": ["Brandenburg Gate"],
  "IS/Reykjavik": ["Hallgrímskirkja"],
  "NO/Tromsø": ["Arctic Cathedral"],
  "SE/Stockholm": ["Stockholm City Hall"],
  "DK/Copenhagen": ["Nyhavn"],
  "FI/Helsinki": ["Helsinki Cathedral"],
  "EE/Tallinn": ["Tallinn Old Town"],
  "LV/Riga": ["House of the Blackheads"],
};

// The landmarks of a whole area, by the country code and the province (admin1 in the geocoding
// answer): a place known for the land around it, not for one city. Every place there gets them, also a
// small town. Cappadocia lies in the province of Nevşehir. The key uses the name the API gives.
export const AREA_LANDMARKS = {
  "TR/Nevşehir Province": ["Rock Chimneys"],
};

// The names of the landmarks of a place: its own, or else the ones of its area, or else none.
function getLandmarkNames(city) {
  if (city === null) {
    return [];
  }
  const cityKey = getCityKey(city);
  if (Object.hasOwn(PLACE_LANDMARKS, cityKey)) {
    return PLACE_LANDMARKS[cityKey];
  }
  const areaKey = getCountryCode(city) + "/" + city.admin1;
  if (city.admin1 !== undefined && Object.hasOwn(AREA_LANDMARKS, areaKey)) {
    return AREA_LANDMARKS[areaKey];
  }
  return [];
}

// The one rule for every place: the start place, the visitor's own place and a searched city.
// A big city gets the skyline in the building style of the place. Any place, big or small, gets its
// landmarks if it has some. The cached land must be drawn again, so the cache gets a new variant.
export function showSkylineForCity(city) {
  isSkylineShown = isBigCity(city);
  shownLandmarks = placeLandmarks(getLandmarkNames(city));
  buildingStyle = BUILDING_STYLES.general;
  if (!isSkylineShown && shownLandmarks.length === 0) {
    setSceneVariant("");
    return;
  }
  if (isSkylineShown) {
    buildingStyle = pickPlaceStyle(BUILDING_STYLES, city);
  }
  setSceneVariant("city " + getCityKey(city));
}

// The name of the city that shows its skyline or its landmarks, or "" while there is nothing to draw.
export function getSkylineName() {
  if (!isSkylineShown && shownLandmarks.length === 0) {
    return "";
  }
  return [buildingStyle.name, ...shownLandmarks.map(({ name }) => name)].join(" ");
}

// Where the first landmark stands in the scene, right of the lake, in grid steps. The next ones stand
// to its right, LANDMARK_GAP apart, so the city shows between them. No other building stands on a
// landmark's spot, so it shows clearly against the mountains.
export const LANDMARK_X = 222;
const LANDMARK_GAP = 8;
// A landmark that would reach past this x is left out, so it does not stand in the join.
const LAST_LANDMARK_X = WIDTH - 4;

// The width of a landmark, in grid steps.
function getLandmarkWidth(landmark) {
  return landmark.rows[0].length * FINE_PIXEL;
}

// Gives each landmark of the list its place in the scene, left to right.
function placeLandmarks(names) {
  const placed = [];
  let x = LANDMARK_X;
  for (const name of names) {
    const landmark = LANDMARKS[name];
    if (x + getLandmarkWidth(landmark) > LAST_LANDMARK_X) {
      break;
    }
    placed.push({ name: name, landmark: landmark, x: x });
    x += getLandmarkWidth(landmark) + LANDMARK_GAP;
  }
  return placed;
}

// True when a building from left to right, in the scene's own x, would stand on a landmark's spot.
function isOnLandmarkSpot(left, right) {
  for (const shown of shownLandmarks) {
    if (right > shown.x - 2 && left < shown.x + getLandmarkWidth(shown.landmark) + 2) {
      return true;
    }
  }
  return false;
}

// The colors of a building that its style does not set (see building-styles.js).
const DEFAULT_COLORS = {
  roof: "#4a4f56",
  trim: "#e8e4da",
  glass: "#4f5d70",
  rail: "#3a3a40",
  shutter: "#4d6b45",
  neon: "#ff5a5a",
};
const CHIMNEY_POT = "#b5603e";
const METAL = "#5c636e";
const WINDOW_GLOW = "#ffd98a";
// The colors for the lit side and the side in the shade.
const LIGHT = "#fff6e0";
const SHADE = "#141824";
// How much of their own colors the buildings keep by day. The rest is the far mountain color, so they
// look far away. A bit less than the landmarks, so a landmark stands out. At night they keep less, so
// they go dark and their windows glow.
const BUILDING_COLOR_SHARE = 0.78;
const NIGHT_COLOR_LOSS = 0.6;
// In a cache, the buildings get the share of the tint that the far mountain color in them gets: more at
// night, when they lose their colors.
const BUILDING_TINT_SHARE = 1 - BUILDING_COLOR_SHARE;
const BUILDING_NIGHT_TINT_SHARE = 1 - BUILDING_COLOR_SHARE * (1 - NIGHT_COLOR_LOSS);
// How many windows glow at night.
const LIT_WINDOW_SHARE = 0.45;

// The buildings of each style, by place in the world: made once, then kept, so the pictures are not
// made again each time the cache draws.
const madeBuildings = new Map();

// A kind of building from a style's list. A kind with a bigger weight comes more often.
function pickKind(kinds, chance) {
  let totalWeight = 0;
  for (const kind of kinds) {
    totalWeight += kind.weight;
  }
  let weightLeft = chance * totalWeight;
  for (const kind of kinds) {
    weightLeft -= kind.weight;
    if (weightLeft < 0) {
      return kind;
    }
  }
  return kinds[kinds.length - 1];
}

// A color from a list for the building at place. It is not the same color as the building before it,
// so 2 houses side by side do not look like one.
function pickColor(colorList, place, seed) {
  let index = Math.floor(pseudoRandom(place, seed) * colorList.length);
  const indexBefore = Math.floor(pseudoRandom(place - 1, seed) * colorList.length);
  if (index === indexBefore && colorList.length > 1) {
    index = (index + 1) % colorList.length;
  }
  return colorList[index];
}

// The building at a place in the world, in a style: { left, right, picture, colors } in grid steps, or
// null for an empty place.
function makeBuilding(place, style) {
  if (pseudoRandom(place, 71) < style.emptyShare) {
    return null;
  }
  const kind = pickKind(style.kinds, pseudoRandom(place, 78));
  const random = (seed) => pseudoRandom(place, seed);
  const isLit = (x, y) => pseudoRandom(place * 31 + x, y + 0.5) < LIT_WINDOW_SHARE;
  const picture = BUILDING_KINDS[kind.kind](random, isLit, kind);
  const width = picture[0].length * FINE_PIXEL;
  let left = place * style.spacing;
  if (!style.inRows) {
    left += toFinePixel(pseudoRandom(place, 73) * Math.max(0, style.spacing - width + 2));
  }
  const colors = {
    wall: pickColor(kind.walls, place, 110),
    roof: pickColor(kind.roofs ?? [DEFAULT_COLORS.roof], place, 111),
    trim: kind.trim ?? DEFAULT_COLORS.trim,
    glass: kind.glass ?? DEFAULT_COLORS.glass,
    rail: kind.rail ?? DEFAULT_COLORS.rail,
    shutter: kind.shutter ?? DEFAULT_COLORS.shutter,
    neon: pickColor(kind.neons ?? [DEFAULT_COLORS.neon], place, 112),
  };
  return { left, right: left + width, picture, colors };
}

function getBuilding(place, style) {
  const key = style.name + " " + place;
  if (!madeBuildings.has(key)) {
    madeBuildings.set(key, makeBuilding(place, style));
  }
  return madeBuildings.get(key);
}

// The colors for the letters of a building picture (see building-pictures.js), mixed with the far
// mountain color. The lit windows and the signs glow at night.
function getBuildingPalette(buildingColors, farMountainColor, nightShare) {
  const colorShare = BUILDING_COLOR_SHARE * (1 - NIGHT_COLOR_LOSS * nightShare);
  const toFar = (color) => mixColors(farMountainColor, color, colorShare);
  const wall = toFar(buildingColors.wall);
  const roof = toFar(buildingColors.roof);
  const glass = toFar(buildingColors.glass);
  return {
    W: wall,
    L: mixColors(wall, LIGHT, 0.22),
    S: mixColors(wall, SHADE, 0.22),
    V: mixColors(wall, SHADE, 0.1),
    T: toFar(buildingColors.trim),
    R: roof,
    Q: mixColors(roof, LIGHT, 0.2),
    K: mixColors(roof, SHADE, 0.25),
    w: glass,
    l: mixColors(glass, WINDOW_GLOW, nightShare),
    D: mixColors(wall, SHADE, 0.6),
    B: toFar(buildingColors.rail),
    G: toFar(buildingColors.shutter),
    C: toFar(CHIMNEY_POT),
    M: toFar(METAL),
    N: mixColors(toFar(buildingColors.neon), buildingColors.neon, nightShare),
  };
}

// Draws the buildings of a big city and the landmark of the place between fromX and toX, in the
// scene's own x. colors.nightShare (see makeShownColors in colors.js) is 0 by day and 1 at night, for
// the windows. In a cache it is 0, and the lit windows go in the night lights (see drawNightLight).
// getHeightShare lowers the buildings near the sea, like the mountains (see joins.js): they sink, so
// their shape stays the same.
export function drawSkyline(colors, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  const baseY = HORIZON_Y - 1;
  if (isSkylineShown) {
    drawBuildings(colors, fromX, toX, getHeightShare, baseY);
    drawStreetLights(fromX, toX, baseY, colors.nightShare, getHeightShare);
    drawNightLight(() => drawStreetLights(fromX, toX, baseY, 1, getHeightShare));
  }
  for (const shown of shownLandmarks) {
    if (fromX <= shown.x && toX >= shown.x + getLandmarkWidth(shown.landmark)) {
      drawWithTintShare(LANDMARK_TINT_SHARE, () =>
        drawLandmark(shown.landmark, shown.x, colors.farMountain, baseY),
      );
    }
  }
}

// Draws the buildings of the city style between fromX and toX, standing on baseY.
function drawBuildings(colors, fromX, toX, getHeightShare, baseY) {
  const spacing = buildingStyle.spacing;
  // A wide building, like a crane, starts a few places to the left of fromX.
  const firstPlace = Math.floor((fromX + worldOffsetX) / spacing) - 3;
  const lastPlace = Math.ceil((toX + worldOffsetX) / spacing);
  // Buildings with the same colors share one palette.
  const palettes = new Map();
  for (let place = firstPlace; place <= lastPlace; place++) {
    const building = getBuilding(place, buildingStyle);
    if (building === null) {
      continue;
    }
    const left = building.left - worldOffsetX;
    const right = building.right - worldOffsetX;
    const shownLeft = Math.max(fromX, left);
    const shownRight = Math.min(toX, right);
    if (shownRight <= shownLeft || isOnLandmarkSpot(left, right)) {
      continue;
    }
    const pictureHeight = building.picture.length * FINE_PIXEL;
    const height = toFinePixel(pictureHeight * getHeightShare((shownLeft + shownRight) / 2));
    if (height < 1) {
      continue;
    }
    const paletteKey = Object.values(building.colors).join(" ");
    if (!palettes.has(paletteKey)) {
      palettes.set(
        paletteKey,
        getBuildingPalette(building.colors, colors.farMountain, colors.nightShare),
      );
    }
    const clip = { fromX: shownLeft, toX: shownRight, bottomY: baseY };
    const drawBuilding = () =>
      drawColorPicture(
        building.picture,
        palettes.get(paletteKey),
        left,
        baseY - height,
        FINE_PIXEL,
        clip,
      );
    drawWithTintShare(BUILDING_TINT_SHARE, drawBuilding, BUILDING_NIGHT_TINT_SHARE);
    const litPalette = { l: WINDOW_GLOW, N: building.colors.neon };
    drawNightLight(() =>
      drawColorPicture(building.picture, litPalette, left, baseY - height, FINE_PIXEL, clip),
    );
  }
}

// How much of its own colors a landmark keeps. The rest is the far mountain color, so the landmark
// looks a bit far away, and the dusk and the night darken it like the mountains. In a cache, its own
// colors get no tint: the landmark gets the tint share of the far mountain color in it.
const LANDMARK_COLOR_SHARE = 0.85;
const LANDMARK_TINT_SHARE = 1 - LANDMARK_COLOR_SHARE;

// A landmark stands on the shore at x, in its own colors, mixed a little with the far mountains.
function drawLandmark(landmark, x, farMountainColor, baseY) {
  const palette = {};
  for (const [letter, color] of Object.entries(landmark.colors)) {
    palette[letter] = mixColors(farMountainColor, color, LANDMARK_COLOR_SHARE);
  }
  const topY = baseY - landmark.rows.length * FINE_PIXEL;
  drawColorPicture(landmark.rows, palette, x, topY, FINE_PIXEL);
}

// The street lights stand this far apart along the shore, in grid steps, and this high above the
// bottom of the buildings, just above the shore line that the seasons draw over the bottom.
const STREET_LIGHT_SPACING = 4;
const STREET_LIGHT_HEIGHT = 3;

// At night, a row of small lights along the shore, under the buildings. They stand at places in the
// world, like the buildings, and none stand where the land sinks into the sea.
function drawStreetLights(fromX, toX, baseY, nightShare, getHeightShare) {
  if (nightShare <= 0) {
    return;
  }
  ctx.fillStyle = WINDOW_GLOW;
  ctx.globalAlpha = nightShare;
  const firstX =
    Math.ceil((fromX + worldOffsetX) / STREET_LIGHT_SPACING) * STREET_LIGHT_SPACING - worldOffsetX;
  for (let x = firstX; x < toX; x += STREET_LIGHT_SPACING) {
    if (getHeightShare(x) > 0.5) {
      ctx.fillRect(x, baseY - STREET_LIGHT_HEIGHT, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}
