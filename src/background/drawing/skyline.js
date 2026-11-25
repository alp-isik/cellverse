// The skyline of a big city: buildings along the far shore, in front of the far forest, with windows
// that light up at night, and street lights along the shore. A few famous cities also get their
// landmark. It shows while the page shows a big city: the start place, the visitor's own place or a
// searched city (see showSkylineForCity).
// The buildings stand at places in the world (worldOffsetX), so the skyline goes on through the joins
// like the mountains. pseudoRandom gives each building its own width, height and roof.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, setSceneVariant, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawColorPicture } from "./shapes.js";

// A place with at least this many people counts as a big city, with a skyline.
const BIG_CITY_POPULATION = 100000;

let isSkylineShown = false;
// The landmark of the city, a key of LANDMARKS, or null.
let shownLandmark = null;

// True for a big city. city is an answer of findCity (see core/geocoding.js), or null for a place that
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

// The one rule for every place: the start place, the visitor's own place and a searched city.
// A big city gets the skyline, and its landmark if it has one.
export function showSkylineForCity(city) {
  if (isBigCity(city)) {
    setSkylineShown(true, city.name);
  } else {
    setSkylineShown(false);
  }
}

// Turns the skyline on or off. cityName picks a landmark, if the city has one. The cached land must be
// drawn again, so the cache gets a new variant.
export function setSkylineShown(isShown, cityName = "") {
  isSkylineShown = isShown;
  shownLandmark = null;
  if (isShown && Object.hasOwn(LANDMARKS, cityName)) {
    shownLandmark = cityName;
  }
  if (isShown) {
    setSceneVariant("city " + shownLandmark);
  } else {
    setSceneVariant("");
  }
}

// The landmarks, drawn in our own style, one grid step per character: d is the dark color of the
// buildings, l its lit side and its windows, w a light color for white roofs, walls and clock faces,
// g a grey shade on white, b glass, r a red for Tokyo Tower, e and f the bronze of the Eiffel Tower and
// its lit side, c and h the warm stone of the Colosseum and its shade, k the shadow in its arches, and
// "." is empty. They stand right of the
// lake, on the far shore, and rise well above the other buildings, so each one is easy to know.
const LANDMARKS = {
  Paris: [
    "........e........",
    "........e........",
    ".......eee.......",
    ".......efe.......",
    ".......efe.......",
    ".......efe.......",
    ".......efe.......",
    "......eefee......",
    "......ef.fe......",
    "......ef.fe......",
    "......ef.fe......",
    ".....eeeeeee.....",
    ".....ef...fe.....",
    ".....ef...fe.....",
    "....ef.....fe....",
    "....ef.....fe....",
    "...ef.......fe...",
    "..eeeeeeeeeeeee..",
    "..efe.......efe..",
    ".efe..eeeee..efe.",
    ".efe.e.....e.efe.",
    "efe..e.....e..efe",
    "efe...........efe",
    "eee...........eee",
  ],
  Sydney: [
    "......w.......................",
    ".....ww.........w.............",
    "....www........ww.............",
    "...wwww.......www......w......",
    "..wwwwg......wwww.....ww......",
    ".wwwwwg.....wwwwg....www......",
    ".wwwwgg....wwwwwg...wwwg..w...",
    "wwwwwgg...wwwwwgg..wwwwg.ww...",
    "wwwwggg..wwwwwwgg.wwwwgg.wwg..",
    "dddddddddddddddddddddddddddddd",
    "dldldldldldldldldldldldldldldl",
    "dddddddddddddddddddddddddddddd",
  ],
  Oslo: [
    "....................wwwww.....",
    "....................wgggw.....",
    "..............wwwwwwwwwwwwww..",
    "........wwwwwwwwwwwwwwwwwwwwww",
    "..wwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
    "ggggg..ddbbbbbbbbbbbbbbbbddggg",
    "ggggg..ddbbbbbbbbbbbbbbbbddggg",
    "gggggggggggggggggggggggggggggg",
  ],
  Istanbul: [
    "d.......................d",
    "d...........d...........d",
    "d...d.......d.......d...d",
    "d...d.....ddddd.....d...d",
    "d...d...ddddddddd...d...d",
    "d...d..ddddddddddd..d...d",
    "d...d.ddddddddddddd.d...d",
    "d...d.dldldldldldld.d...d",
    "d..ddddddddddddddddddd..d",
    "d.ddddddddddddddddddddd.d",
    "ddddddddddddddddddddddddd",
    "ddlddddlddddldddddlddddld",
    "ddlddddlddddldddddlddddld",
    "ddddddddddddddddddddddddd",
  ],
  London: [
    "....d..................",
    "....d..................",
    "...ddd.................",
    "...dld.................",
    "..ddddd................",
    "..dldld................",
    ".ddddddd...............",
    ".dwwwwwd...............",
    ".dwwdwwd...............",
    ".dwwddwd...............",
    ".dwwwwwd...............",
    ".ddddddd...............",
    ".dldldld...............",
    ".dldldld...............",
    ".ddddddd...............",
    ".dldldld...............",
    ".dldldld...............",
    ".ddddddd....d......d...",
    ".dldldld...ddd....ddd..",
    ".dldldld.dddddddddddddd",
    ".ddddddd.dldldldldldldl",
    ".dldldld.dddddddddddddd",
    ".dldldld.dldldldldldldl",
    "ddddddddddddddddddddddd",
  ],
  "New York": [
    ".....d.....",
    ".....d.....",
    ".....d.....",
    ".....d.....",
    "....ddd....",
    "....dld....",
    "...ddddd...",
    "...dldld...",
    "...ddddd...",
    "..ddddddd..",
    "..dldldld..",
    "..ddddddd..",
    "..dldldld..",
    "..ddddddd..",
    "..dldldld..",
    "..ddddddd..",
    "..dldldld..",
    ".ddddddddd.",
    ".dldldldld.",
    ".ddddddddd.",
    ".dldldldld.",
    ".ddddddddd.",
    ".dldldldld.",
    "ddddddddddd",
    "dldldldldld",
    "ddddddddddd",
    "dldldldldld",
    "ddddddddddd",
  ],
  Tokyo: [
    "........r........",
    "........r........",
    ".......rrr.......",
    ".......www.......",
    ".......www.......",
    ".......rrr.......",
    ".......rrr.......",
    "......rrrrr......",
    "......rr.rr......",
    "......rr.rr......",
    ".....wwwwwww.....",
    ".....wrrrrrw.....",
    ".....rr...rr.....",
    ".....rr...rr.....",
    "....rr.....rr....",
    "....rr.....rr....",
    "...rr.......rr...",
    "..wwwwwwwwwwwww..",
    "..rrr.......rrr..",
    ".rrr..rrrrr..rrr.",
    ".rrr.r.....r.rrr.",
    "rrr..r.....r..rrr",
    "www...........www",
    "rrr...........rrr",
  ],
  Rome: [
    ".hhhhccccccccccchh............",
    "hkkhkkckkckkckkckk............",
    "hkkhkkckkckkckkckk............",
    "hhhhhccccccccccccccccchh......",
    "hkkhkkckkckkckkckkckkckk......",
    "hkkhkkckkckkckkckkckkckk......",
    "hhhhhcccccccccccccccccccchhhhh",
    "hkkhkkckkckkckkckkckkckkckkhkk",
    "hkkhkkckkckkckkckkckkckkckkhkk",
    "hhhhhcccccccccccccccccccchhhhh",
    "hkkhkkckkckkckkckkckkckkckkhkk",
    "hkkhkkckkckkckkckkckkckkckkhkk",
    "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
  ],
};
// Where the landmarks stand in the scene: the left side, in grid steps. No other building stands on the
// landmark's spot, so it shows clearly against the mountains.
const LANDMARK_X = 222;

// The width of a landmark, in grid steps.
function getLandmarkWidth(rows) {
  return rows[0].length;
}

// True when a building from left to right, in the scene's own x, would stand on the landmark's spot.
function isOnLandmarkSpot(left, right) {
  if (shownLandmark === null) {
    return false;
  }
  if (right > LANDMARK_X - 2 && left < LANDMARK_X + getLandmarkWidth(LANDMARKS[shownLandmark]) + 2) {
    return true;
  }
  return false;
}

// Each building has a place this wide in the world, and stands at a random x in it.
const BUILDING_SPACING = 7;
const LOWEST_BUILDING = 5;
const TALLEST_EXTRA = 17;
// Some places have no building, so the far forest shows between groups of buildings.
const EMPTY_PLACE_SHARE = 0.15;
// The buildings are mixed toward this dark grey, so they stand out from the far mountains.
const BUILDING_GREY = "#3a4256";
const WINDOW_GLOW = "#ffd98a";

// The roof of a building: "flat", "setback" (a tall tower with a narrower top part) or "sloped"
// (a low building with a roof in steps).
const TOWER_HEIGHT = 12;

function getRoofKind(place, width, height) {
  const chance = pseudoRandom(place, 77);
  if (height >= TOWER_HEIGHT && chance < 0.5) {
    return "setback";
  }
  if (height < TOWER_HEIGHT && width >= 5 && chance < 0.35) {
    return "sloped";
  }
  return "flat";
}

// The buildings of a place in the world: { left, right, height, hasAntenna, roofKind }, or null for
// an empty place.
function getBuilding(place) {
  if (pseudoRandom(place, 71) < EMPTY_PLACE_SHARE) {
    return null;
  }
  const width = 4 + Math.round(pseudoRandom(place, 72) * 4);
  const left = place * BUILDING_SPACING + Math.round(pseudoRandom(place, 73) * 2);
  // Most buildings are low, a few are towers.
  const heightShare = pseudoRandom(place, 74) * pseudoRandom(place, 75);
  const height = LOWEST_BUILDING + Math.round(heightShare * TALLEST_EXTRA);
  const roofKind = getRoofKind(place, width, height);
  return { left, right: left + width, height, hasAntenna: pseudoRandom(place, 76) < 0.2, roofKind };
}

// Draws the buildings between fromX and toX, in the scene's own x. colors.nightShare (see camera.js)
// is 0 by day and 1 at night, for the windows. getHeightShare lowers the buildings near the sea, like
// the mountains (see joins.js).
export function drawSkyline(colors, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  if (!isSkylineShown) {
    return;
  }
  const bodyColor = mixColors(colors.farMountain, BUILDING_GREY, 0.55);
  const dayWindowColor = mixColors(bodyColor, "#c8d4e8", 0.3);
  // The left side of each building catches more light, so it stands out from the one behind it.
  const litSideColor = mixColors(bodyColor, "#c8d4e8", 0.12);
  const baseY = HORIZON_Y - 1;
  const firstPlace = Math.floor((fromX + worldOffsetX) / BUILDING_SPACING) - 1;
  const lastPlace = Math.ceil((toX + worldOffsetX) / BUILDING_SPACING);
  for (let place = firstPlace; place <= lastPlace; place++) {
    const building = getBuilding(place);
    if (building === null) {
      continue;
    }
    // The building in the scene's own x, cut to the part between fromX and toX.
    const left = Math.max(fromX, building.left - worldOffsetX);
    const right = Math.min(toX, building.right - worldOffsetX);
    if (right <= left || isOnLandmarkSpot(left, right)) {
      continue;
    }
    const height = toFinePixel(building.height * getHeightShare((left + right) / 2));
    if (height < 1) {
      continue;
    }
    const topY = baseY - height;
    drawBuilding(left, right, topY, baseY, building, bodyColor, litSideColor);
    if (building.hasAntenna && right - left >= 2) {
      ctx.fillStyle = bodyColor;
      ctx.fillRect(toFinePixel((left + right) / 2), topY - 3, FINE_PIXEL, 3);
    }
    if (building.roofKind === "setback" && right - left >= 3) {
      // The top part is narrower, so each part gets its own windows.
      const setbackY = toFinePixel(topY + height * 0.35);
      drawWindows(left + 1, right - 1, topY, setbackY + 1, building, colors.nightShare, dayWindowColor);
      drawWindows(left, right, setbackY, baseY, building, colors.nightShare, dayWindowColor);
    } else {
      drawWindows(left, right, topY, baseY, building, colors.nightShare, dayWindowColor);
    }
  }
  drawStreetLights(fromX, toX, baseY, colors.nightShare, getHeightShare);
  if (shownLandmark !== null && fromX <= LANDMARK_X && toX >= LANDMARK_X + getLandmarkWidth(LANDMARKS[shownLandmark])) {
    drawLandmark(LANDMARKS[shownLandmark], bodyColor, colors.farMountain, baseY);
  }
}

// A landmark stands on the shore, in the same dark color as the buildings. Its white and red parts are
// mixed with the far mountains, so the night darkens them too.
function drawLandmark(rows, darkColor, farMountainColor, baseY) {
  const palette = {
    d: darkColor,
    l: mixColors(darkColor, "#c8d0dc", 0.35),
    w: mixColors(farMountainColor, "#f4f4ee", 0.7),
    g: mixColors(farMountainColor, "#aab0bc", 0.6),
    b: mixColors(farMountainColor, "#6f9cc0", 0.6),
    r: mixColors(farMountainColor, "#e0402a", 0.75),
    e: mixColors(farMountainColor, "#5a4232", 0.8),
    f: mixColors(farMountainColor, "#9a7656", 0.8),
    c: mixColors(farMountainColor, "#ead6b0", 0.75),
    h: mixColors(farMountainColor, "#bca07a", 0.75),
    k: mixColors(farMountainColor, "#5a4632", 0.75),
  };
  drawColorPicture(rows, palette, LANDMARK_X, baseY - rows.length, 1);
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
  const firstX = Math.ceil((fromX + worldOffsetX) / STREET_LIGHT_SPACING) * STREET_LIGHT_SPACING - worldOffsetX;
  for (let x = firstX; x < toX; x += STREET_LIGHT_SPACING) {
    if (getHeightShare(x) > 0.5) {
      ctx.fillRect(x, baseY - STREET_LIGHT_HEIGHT, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}

// Rows of small windows: light grey by day. At night some of them glow. pseudoRandom picks which ones,
// the same in every frame.
// The body of a building, with its roof and a lit left edge. A tower with a setback is 1 step
// narrower on each side in its top part. A sloped roof goes up in steps of 1 fine pixel to a ridge.
function drawBuilding(left, right, topY, baseY, building, bodyColor, litSideColor) {
  const height = baseY - topY;
  let bodyTopY = topY;
  if (building.roofKind === "setback" && right - left >= 3) {
    bodyTopY = toFinePixel(topY + height * 0.35);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left + 1, topY, right - left - 2, bodyTopY - topY);
    ctx.fillStyle = litSideColor;
    ctx.fillRect(left + 1, topY, FINE_PIXEL, bodyTopY - topY);
  }
  if (building.roofKind === "sloped") {
    ctx.fillStyle = bodyColor;
    for (let step = 1; step <= 3; step++) {
      const inset = step * FINE_PIXEL * 1.5;
      if (right - left - 2 * inset > 0) {
        ctx.fillRect(left + inset, topY - step * FINE_PIXEL, right - left - 2 * inset, FINE_PIXEL);
      }
    }
  }
  ctx.fillStyle = bodyColor;
  ctx.fillRect(left, bodyTopY, right - left, baseY - bodyTopY);
  ctx.fillStyle = litSideColor;
  ctx.fillRect(left, bodyTopY, FINE_PIXEL, baseY - bodyTopY);
}

function drawWindows(left, right, topY, baseY, building, nightShare, dayWindowColor) {
  for (let y = topY + 1; y < baseY - 1; y += 2) {
    for (let x = toFinePixel(left + FINE_PIXEL); x < right - FINE_PIXEL; x += 1.5) {
      const isLitAtNight = pseudoRandom(x + building.left * 3, y) < 0.45;
      ctx.fillStyle = dayWindowColor;
      if (nightShare > 0 && isLitAtNight) {
        ctx.fillStyle = mixColors(dayWindowColor, WINDOW_GLOW, nightShare);
      }
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    }
  }
}
