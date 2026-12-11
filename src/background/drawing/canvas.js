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
// In the pass of a cache layer, every part erases what is under it (see drawInLayer), also a part
// drawn on another canvas first, like a side of a join.
export function drawWith(otherCtx, drawPart) {
  const previousCtx = ctx;
  const previousComposite = otherCtx.globalCompositeOperation;
  ctx = otherCtx;
  if (cachePass !== null && cachePass.layerName !== null) {
    otherCtx.globalCompositeOperation = "destination-out";
  }
  drawPart();
  otherCtx.globalCompositeOperation = previousComposite;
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
// A scene part gets colors tinted for the time of day, which carry their day colors (see
// makeShownColors in colors.js). Then the cache draws the part in its day colors, and lays the tint
// over a copy (see getTintedCopy). So when the tint changes at dawn and dusk, only the copy is made
// again. The part is drawn again only when its day colors change, like with settled snow or frost.
const drawingCache = new Map();

// name: a name for this part of the scene, different for each part.
// colors: all the colors the part uses. A change in them makes the cache draw the part again.
// drawPart(partColors): a function that draws the part. It must use partColors, not colors: for
// tinted colors they are the day colors.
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
  if (colors.dayColors === undefined) {
    const cached = getDrawnPart(name, colors, () => drawPart(colors), area, false);
    return cached.picture.canvas;
  }
  const dayColors = colors.dayColors;
  const cached = getDrawnPart(name, dayColors, () => drawPart(dayColors), area, true);
  return getTintedCopy(cached, colors);
}

// Returns the cache of a part, drawn with the colors in colorsKey. isTinted is true when a tinted copy
// is made of it: then the part also gets its layers (see drawInLayer).
function getDrawnPart(name, colors, drawPart, area, isTinted) {
  // A season stands at another place in the world when the place has fewer seasons (see layout.js),
  // and its mountains follow worldOffsetX, so it is part of the key too.
  const colorsKey =
    sceneVariant + " " + landVariant + " " + worldOffsetX + " " + JSON.stringify(colors);
  let cached = drawingCache.get(name);
  if (cached === undefined) {
    cached = {
      picture: makeHiddenCanvas(),
      layers: new Map(),
      tintedCopy: null,
      area: null,
      colorsKey: null,
    };
    drawingCache.set(name, cached);
  }

  // A part can move to another area, like a model after a drag in the edit mode.
  if (!isSameArea(cached.area, area)) {
    fitToArea(cached.picture, area);
    cached.layers = new Map();
    cached.area = { ...area };
    cached.colorsKey = null;
  }

  if (cached.colorsKey !== colorsKey) {
    drawPartAgain(cached, drawPart, isTinted);
    cached.colorsKey = colorsKey;
    if (cached.tintedCopy !== null) {
      cached.tintedCopy.tintKey = null;
    }
  }
  return cached;
}

function makeHiddenCanvas() {
  const hiddenCanvas = document.createElement("canvas");
  return { canvas: hiddenCanvas, ctx: hiddenCanvas.getContext("2d") };
}

// Sizes a hidden canvas for an area of the scene, with the grid transform of that area.
function fitToArea(hidden, area) {
  hidden.canvas.width = area.width * PIXELS_PER_STEP;
  hidden.canvas.height = area.height * PIXELS_PER_STEP;
  setAreaTransform(hidden.ctx, area);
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

// The pass a cache draws now, for drawInLayer. null outside a cache, and while a cache draws a part
// that gets no tinted copy. In the day pass, layerName is null and layerShares collects the layers
// the part uses. In the pass of a layer, layerName is its name.
let cachePass = null;

// The layer of the lights that are on only at night. It has no tint shares: it gets no tint, and it is
// laid over the copy as strong as the night (see getTintedCopy).
const NIGHT_LIGHTS = "night lights";

// Draws the whole part in the day pass. Then each layer the part used gets its own pass, on its own
// hidden canvas.
function drawPartAgain(cached, drawPart, isTinted) {
  let dayPass = null;
  const layerShares = new Map();
  if (isTinted) {
    dayPass = { layerName: null, layerShares };
  }
  drawInPass(dayPass, cached.picture, cached.area, drawPart);

  const layers = new Map();
  for (const [layerName, tintShares] of layerShares) {
    let layer = cached.layers.get(layerName);
    if (layer === undefined) {
      layer = makeHiddenCanvas();
      fitToArea(layer, cached.area);
    }
    layer.tintShares = tintShares;
    drawInPass({ layerName }, layer, cached.area, drawPart);
    layers.set(layerName, layer);
  }
  cached.layers = layers;
}

function drawInPass(pass, hidden, area, drawPart) {
  const previousPass = cachePass;
  cachePass = pass;
  hidden.ctx.clearRect(area.x, area.y, area.width, area.height);
  drawWith(hidden.ctx, drawPart);
  cachePass = previousPass;
}

// Draws a part that the night tint makes darker less than the rest, like the snow on the mountains in
// the moonlight. tintShare is the share of the tint it gets: 0 for none, 1 for all of it. A part that
// gets a bigger share at night, like a building that loses its colors, gives nightTintShare: the share
// goes from tintShare to nightTintShare with colors.nightShare.
// Outside a cache it only draws the part: its colors have their own share of the tint there.
export function drawWithTintShare(tintShare, drawPart, nightTintShare = tintShare) {
  const shares = { day: tintShare, night: nightTintShare };
  drawInLayer("tint share " + tintShare + " " + nightTintShare, shares, drawPart, true);
}

// Draws a light that is always on, like the cabin window. The tint does not change its color.
export function drawLight(drawPart) {
  drawWithTintShare(0, drawPart);
}

// Draws the lit look of a light that is on only at night, like a lit window of the skyline. Only a
// cache draws it, in its own layer, which fades in with the night (see getTintedCopy). So the part
// draws its look by day from colors.nightShare: 0 in the day colors. Outside a cache, the part
// draws its lit look itself from colors.nightShare, and this draws nothing.
export function drawNightLight(drawLitPart) {
  drawInLayer(NIGHT_LIGHTS, null, drawLitPart, false);
}

// The day pass draws the whole part, and notes the layers it uses. The pass of a layer paints only the
// parts of that layer. Every other part erases what is under it there (see drawWith), so the layer
// holds only the parts of it that nothing covers. isInDayPicture is false for a part that the day
// pass leaves out: it erases nothing in the other passes.
function drawInLayer(layerName, tintShares, drawPart, isInDayPicture) {
  if (cachePass === null) {
    if (isInDayPicture) {
      drawPart();
    }
    return;
  }
  if (cachePass.layerName === null) {
    cachePass.layerShares.set(layerName, tintShares);
    if (isInDayPicture) {
      drawPart();
    }
    return;
  }
  if (cachePass.layerName === layerName) {
    const composite = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "source-over";
    drawPart();
    ctx.globalCompositeOperation = composite;
    return;
  }
  if (isInDayPicture) {
    drawPart();
  }
}

// A hidden canvas for one layer while getTintedCopy tints it. It grows to the biggest cache.
const layerTint = makeHiddenCanvas();

// Returns the picture of a part with the tint of colors laid over it: the picture, a fill in the tint
// color as strong as the tint amount, on the pixels the picture has ("source-atop"). That mixes each
// pixel toward the tint, like tintColors mixes each color. Each layer gets its share of the tint, and
// the night lights are laid over it as strong as the night (colors.nightShare).
function getTintedCopy(cached, colors) {
  const tint = colors.skyTint;
  const amount = colors.skyTintAmount;
  const nightShare = colors.nightShare;
  const hasNightLights = cached.layers.has(NIGHT_LIGHTS) && nightShare > 0;
  if (amount === 0 && !hasNightLights) {
    return cached.picture.canvas;
  }
  if (cached.tintedCopy === null) {
    cached.tintedCopy = makeHiddenCanvas();
    cached.tintedCopy.tintKey = null;
  }
  const copy = cached.tintedCopy;
  const tintKey = tint + " " + amount + " " + nightShare;
  if (copy.tintKey === tintKey) {
    return copy.canvas;
  }

  const width = cached.picture.canvas.width;
  const height = cached.picture.canvas.height;
  if (copy.canvas.width !== width || copy.canvas.height !== height) {
    copy.canvas.width = width;
    copy.canvas.height = height;
  }
  copyPicture(copy.ctx, cached.picture.canvas);
  layTint(copy.ctx, width, height, tint, amount);

  for (const [layerName, layer] of cached.layers) {
    if (layerName === NIGHT_LIGHTS) {
      continue;
    }
    if (layerTint.canvas.width < width || layerTint.canvas.height < height) {
      layerTint.canvas.width = Math.max(layerTint.canvas.width, width);
      layerTint.canvas.height = Math.max(layerTint.canvas.height, height);
    }
    const shares = layer.tintShares;
    const tintShare = shares.day + (shares.night - shares.day) * nightShare;
    copyPicture(layerTint.ctx, layer.canvas);
    layTint(layerTint.ctx, width, height, tint, amount * tintShare);
    copy.ctx.drawImage(layerTint.canvas, 0, 0, width, height, 0, 0, width, height);
  }

  if (hasNightLights) {
    copy.ctx.globalAlpha = nightShare;
    copy.ctx.drawImage(cached.layers.get(NIGHT_LIGHTS).canvas, 0, 0);
    copy.ctx.globalAlpha = 1;
  }
  copy.tintKey = tintKey;
  return copy.canvas;
}

// Puts a picture on the top left of a canvas in place of all it had. "copy" clears the rest, so no
// clearRect is needed: that saves a pass over every pixel.
function copyPicture(targetCtx, picture) {
  targetCtx.globalCompositeOperation = "copy";
  targetCtx.drawImage(picture, 0, 0);
  targetCtx.globalCompositeOperation = "source-over";
}

// Fills a canvas with the tint color, as strong as amount, only where it has pixels.
function layTint(tintCtx, width, height, tint, amount) {
  if (amount === 0) {
    return;
  }
  tintCtx.globalCompositeOperation = "source-atop";
  tintCtx.globalAlpha = amount;
  tintCtx.fillStyle = tint;
  tintCtx.fillRect(0, 0, width, height);
  tintCtx.globalAlpha = 1;
  tintCtx.globalCompositeOperation = "source-over";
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
