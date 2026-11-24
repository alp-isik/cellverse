// The skyline of a big city: buildings along the far shore, in front of the far forest, with windows
// that light up at night, and street lights along the shore. It shows while the page shows a big searched city (see city-search.js).
// The buildings stand at places in the world (worldOffsetX), so the skyline goes on through the joins
// like the mountains. pseudoRandom gives each building its own width, height and roof.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, setSceneVariant, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";

let isSkylineShown = false;

// Turns the skyline on or off. The cached land must be drawn again, so the cache gets a new variant.
export function setSkylineShown(isShown) {
  isSkylineShown = isShown;
  if (isShown) {
    setSceneVariant("city");
  } else {
    setSceneVariant("");
  }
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

// The buildings of a place in the world: { left, right, height, hasAntenna }, or null for an empty place.
function getBuilding(place) {
  if (pseudoRandom(place, 71) < EMPTY_PLACE_SHARE) {
    return null;
  }
  const width = 4 + Math.round(pseudoRandom(place, 72) * 4);
  const left = place * BUILDING_SPACING + Math.round(pseudoRandom(place, 73) * 2);
  // Most buildings are low, a few are towers.
  const heightShare = pseudoRandom(place, 74) * pseudoRandom(place, 75);
  const height = LOWEST_BUILDING + Math.round(heightShare * TALLEST_EXTRA);
  return { left, right: left + width, height, hasAntenna: pseudoRandom(place, 76) < 0.2 };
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
    if (right <= left) {
      continue;
    }
    const height = toFinePixel(building.height * getHeightShare((left + right) / 2));
    if (height < 1) {
      continue;
    }
    const topY = baseY - height;
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left, topY, right - left, height);
    if (building.hasAntenna && right - left >= 2) {
      ctx.fillRect(toFinePixel((left + right) / 2), topY - 3, FINE_PIXEL, 3);
    }
    drawWindows(left, right, topY, baseY, building, colors.nightShare, dayWindowColor);
  }
  drawStreetLights(fromX, toX, baseY, colors.nightShare, getHeightShare);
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
