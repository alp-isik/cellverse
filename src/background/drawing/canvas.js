// The canvas, the grid, layers and the drawing cache. The other files in this folder draw with ctx.
// The canvas is small. CSS scales it up, so each canvas pixel becomes a big, sharp block.

// The scene is planned on a 320 x 180 grid, and all positions in the code use this grid.
// The canvas has twice as many pixels each way, so 1 grid step is 2 canvas pixels.
// Big shapes use whole steps. Fine details, like leaves and grass, use FINE_PIXEL:
// half a step, which is 1 canvas pixel.
export const WIDTH = 320;
export const HEIGHT = 180;
export const HORIZON_Y = 100;
// All seasons and scenes have their shore at y 140, so the shore stays level through the joins.
export const SHORE_Y = 140;
export const PIXELS_PER_STEP = 2;
export const FINE_PIXEL = 1 / PIXELS_PER_STEP;

export const canvas = document.getElementById("background");
canvas.width = WIDTH * PIXELS_PER_STEP;
canvas.height = HEIGHT * PIXELS_PER_STEP;
const screenCtx = canvas.getContext("2d");
// From here on, every drawing call uses grid steps. The canvas turns them into canvas pixels.
screenCtx.scale(PIXELS_PER_STEP, PIXELS_PER_STEP);

// The context that all drawing functions draw on. It is the screen,
// except while a part is drawn on a hidden canvas (by the cache, or on a layer).
export let ctx = screenCtx;

// Room on both sides of a scene, in grid steps. Trees at the edge of a scene reach into it,
// so they show over the strip next to the scene when the camera moves (see world-view.js).
export const SCENE_MARGIN = 48;

// Where the scene that is drawn now stands in the world, in grid steps (see world-view.js).
// The mountains use it, so the mountain range goes on from one part of the world to the next.
export let worldOffsetX = 0;

// A name for a different look of the whole world, like "city" when the skyline shows (see skyline.js).
// It is part of the cache key, so every cached part is drawn again when it changes.
let sceneVariant = "";

export function setSceneVariant(variant) {
  sceneVariant = variant;
}

// A name for the land at the place, like "mountains 0.37" (see mountains.js). It is part of the cache
// key too, so the cached land is drawn again when the land facts of the place come in.
let landVariant = "";

export function setLandVariant(variant) {
  landVariant = variant;
}

// Other files change worldOffsetX with this function: a file can read a variable of another file,
// but it cannot change it.
export function setWorldOffsetX(x) {
  worldOffsetX = x;
}

// A layer is a hidden canvas with the same grid as the screen, and SCENE_MARGIN on both sides.
export function makeLayer() {
  const layerCanvas = document.createElement("canvas");
  layerCanvas.width = (WIDTH + 2 * SCENE_MARGIN) * PIXELS_PER_STEP;
  layerCanvas.height = HEIGHT * PIXELS_PER_STEP;
  const layerCtx = layerCanvas.getContext("2d");
  layerCtx.setTransform(PIXELS_PER_STEP, 0, 0, PIXELS_PER_STEP, SCENE_MARGIN * PIXELS_PER_STEP, 0);
  return { canvas: layerCanvas, ctx: layerCtx, drawnInRound: -1 };
}

// Draws on a layer instead of the screen. drawPart draws with ctx as usual.
export function drawOnLayer(layer, drawPart) {
  layer.ctx.clearRect(-SCENE_MARGIN, 0, WIDTH + 2 * SCENE_MARGIN, HEIGHT);
  drawWith(layer.ctx, drawPart);
}

// Draws on another canvas context instead of the screen, with its own grid transform. After drawPart,
// ctx is the canvas we drew on before, which is not always the screen.
export function drawWith(otherCtx, drawPart) {
  const previousCtx = ctx;
  ctx = otherCtx;
  drawPart();
  ctx = previousCtx;
}

// Sets the transform of a hidden canvas so the top left corner of area (in grid steps) lands on the
// top left of the canvas.
export function setAreaTransform(areaCtx, area) {
  areaCtx.setTransform(
    PIXELS_PER_STEP,
    0,
    0,
    PIXELS_PER_STEP,
    -area.x * PIXELS_PER_STEP,
    -area.y * PIXELS_PER_STEP,
  );
}

// How many screen pixels make one canvas pixel. The canvas covers the window (object-fit: cover), so
// a window with another shape than the canvas shows only the middle of it.
export function getCoverScale() {
  return Math.max(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
}

// Puts a layer on the current canvas, with the left edge of its scene at offsetX.
export function drawLayerAt(layer, offsetX) {
  ctx.drawImage(layer.canvas, offsetX - SCENE_MARGIN, 0, WIDTH + 2 * SCENE_MARGIN, HEIGHT);
}

// Puts only a strip of a layer on the current canvas: fromX to fromX + width, in the layer's own x.
// It is faster than the whole layer when only that strip has a drawing, like a side of a join.
export function drawLayerStrip(layer, fromX, width) {
  const sourceX = (fromX + SCENE_MARGIN) * PIXELS_PER_STEP;
  const sourceWidth = width * PIXELS_PER_STEP;
  ctx.drawImage(
    layer.canvas,
    sourceX,
    0,
    sourceWidth,
    layer.canvas.height,
    fromX,
    0,
    width,
    HEIGHT,
  );
}

// The parts of a scene that do not move (mountains, forests, fields, trees) take long to draw.
// drawCached draws them once on a hidden canvas, and after that it only copies the picture.
// It draws them again when their colors change, for example when the evening tint gets stronger.
const drawingCache = new Map();

// name: a name for this part of the scene, different for each part.
// colors: all the colors the part uses. A change in them makes the cache draw the part again.
// drawPart: a function that draws the part.
export function drawCached(name, colors, drawPart) {
  const cachedCanvas = getCachedCanvas(name, colors, drawPart);
  ctx.drawImage(cachedCanvas, SCENE_AREA.x, SCENE_AREA.y, SCENE_AREA.width, SCENE_AREA.height);
}

// The whole scene with its margins, as an area for getCachedCanvas.
const SCENE_AREA = { x: -SCENE_MARGIN, y: 0, width: WIDTH + 2 * SCENE_MARGIN, height: HEIGHT };

// Returns the hidden canvas for a part of the scene. It draws the part first if the colors changed.
// area is the part of the scene the canvas holds, in grid steps: { x, y, width, height }.
// A small area, like one tier of a tree, keeps the hidden canvas small.
export function getCachedCanvas(name, colors, drawPart, area = SCENE_AREA) {
  // A season stands at another place in the world when the place has fewer seasons (see layout.js),
  // and its mountains follow worldOffsetX, so it is part of the key too.
  const colorsKey =
    sceneVariant + " " + landVariant + " " + worldOffsetX + " " + JSON.stringify(colors);
  let cached = drawingCache.get(name);
  if (cached === undefined) {
    const hiddenCanvas = document.createElement("canvas");
    cached = {
      canvas: hiddenCanvas,
      ctx: hiddenCanvas.getContext("2d"),
      area: null,
      colorsKey: null,
    };
    drawingCache.set(name, cached);
  }

  // A part can move to another area, like a model after a drag in the edit mode.
  if (!isSameArea(cached.area, area)) {
    cached.canvas.width = area.width * PIXELS_PER_STEP;
    cached.canvas.height = area.height * PIXELS_PER_STEP;
    setAreaTransform(cached.ctx, area);
    cached.area = { ...area };
    cached.colorsKey = null;
  }

  if (cached.colorsKey !== colorsKey) {
    cached.ctx.clearRect(area.x, area.y, area.width, area.height);
    drawWith(cached.ctx, drawPart);
    cached.colorsKey = colorsKey;
  }
  return cached.canvas;
}

function isSameArea(oldArea, area) {
  if (oldArea === null) {
    return false;
  }
  return (
    oldArea.x === area.x &&
    oldArea.y === area.y &&
    oldArea.width === area.width &&
    oldArea.height === area.height
  );
}

// Makes the cache draw a part again the next time it is used, for example after a model moved.
// The parts named after it, like "autumn-near" for "autumn", are drawn again too.
export function redrawCachedLater(name) {
  for (const [cachedName, cached] of drawingCache) {
    if (cachedName === name || cachedName.startsWith(name + "-")) {
      cached.colorsKey = null;
    }
  }
}

// Rounds a value down to a whole fine pixel, so shapes stay sharp and never blur.
export function toFinePixel(value) {
  return Math.floor(value * PIXELS_PER_STEP) / PIXELS_PER_STEP;
}
