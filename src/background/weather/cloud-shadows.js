// Cloud shadows: each cloud in the sky throws a faint dark oval on the ground in front of the shore,
// and the oval drifts with its cloud. Only in sunlight: none at night, and none under a full cloud
// cover, where the light has no direction. Each scene and join draws them on its own ground, before
// the trees and houses that stand on it, so a tree in front of a shadow covers it.
// A part that stands in a shadow is shaded too: a tree or a bench whose foot is in an oval (from its
// top down to its foot, across the width of the oval at its foot), a flat part like the path where the
// oval lies on it (shadeModelsInCloudShadows), and a person or a dog (getCloudShadeAt).

import {
  FINE_PIXEL,
  HEIGHT,
  PIXELS_PER_STEP,
  ctx,
  drawWith,
  getCachedCanvas,
  toFinePixel,
} from "../drawing/canvas.js";
import { isShownAtPlace } from "../drawing/models.js";
import { getCloudBottoms } from "../sky/clouds.js";

export const SHADOW_COLOR = "#1c2a3a";
const SHADOW_OPACITY = 0.14;
// The clouds fly between y 28 and y 70. The shore is at y 140 in every season.
// A higher cloud is further away, so its shadow falls further back, nearer the shore, and is flatter.
const HIGHEST_CLOUD_Y = 28;
const FURTHEST_SHADOW_Y = 148;
const SHADOW_DROP_PER_STEP = 0.55;
// Room around the box of a model, for leaves and snow that reach past its box (for clicks).
const MODEL_MARGIN = 12;

// The shadows on a piece (a season or a join): { opacity, ovals }, each oval { centerX, centerY,
// halfWidth, halfHeight } in the piece's x. No ovals when there is no sunlight.
// sky holds the sky colors and offsetX, where the piece is on the screen.
function getCloudShadows(sky, time) {
  const skyColors = sky.colors;
  // starBrightness is 0 by day and 1 at night. Clouds and fog dim the sun (lightVisibility).
  const sunShare = (1 - skyColors.starBrightness) * skyColors.lightVisibility;
  if (skyColors.isLightHidden === true || sunShare <= 0) {
    return { opacity: 0, ovals: [] };
  }
  // The clouds are in screen x.
  const ovals = getCloudBottoms(time).map((cloud) => {
    const nearness = cloud.y - HIGHEST_CLOUD_Y;
    return {
      centerX: (cloud.left + cloud.right) / 2 - sky.offsetX,
      centerY: FURTHEST_SHADOW_Y + nearness * SHADOW_DROP_PER_STEP,
      halfWidth: (cloud.right - cloud.left) / 2 + 6,
      halfHeight: 2 + nearness * 0.06,
    };
  });
  return { opacity: SHADOW_OPACITY * sunShare, ovals };
}

// Half the width of an oval at a row y, or null when the row misses the oval.
function getRowHalfWidth(oval, y) {
  const dy = y - oval.centerY;
  if (Math.abs(dy) > oval.halfHeight) {
    return null;
  }
  return oval.halfWidth * Math.sqrt(1 - (dy / oval.halfHeight) * (dy / oval.halfHeight));
}

// pieceWidth is the width of the piece. Each piece draws only on its own strip, so a shadow over the
// edge of a season is not drawn twice.
export function drawCloudShadows(sky, time, pieceWidth) {
  const shadows = getCloudShadows(sky, time);
  if (shadows.ovals.length === 0) {
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, pieceWidth, HEIGHT);
  ctx.clip();
  ctx.fillStyle = SHADOW_COLOR;
  ctx.globalAlpha = shadows.opacity;
  // Each oval is filled on its own, so where two shadows lie over each other, the ground is darker.
  for (const oval of shadows.ovals) {
    ctx.beginPath();
    addOvalToPath(oval);
    ctx.fill();
  }
  ctx.restore();
}

// Adds a flat oval to the path, one row of fine pixels at a time, so its edge stays sharp like the
// rest of the scene.
function addOvalToPath(oval) {
  for (let dy = -oval.halfHeight; dy <= oval.halfHeight; dy += FINE_PIXEL) {
    const rowHalfWidth = getRowHalfWidth(oval, oval.centerY + dy);
    const left = toFinePixel(oval.centerX - rowHalfWidth);
    const width = toFinePixel(rowHalfWidth * 2);
    ctx.rect(left, toFinePixel(oval.centerY + dy), width, FINE_PIXEL);
  }
}

// How much shade a person or an animal that stands at (x, footY) gets: the opacity of the shadow its
// foot is in, else 0. Mix its colors toward SHADOW_COLOR by it, like the ground under it.
export function getCloudShadeAt(x, footY, sky, time) {
  const shadows = getCloudShadows(sky, time);
  for (const oval of shadows.ovals) {
    const rowHalfWidth = getRowHalfWidth(oval, footY);
    if (rowHalfWidth !== null && Math.abs(x - oval.centerX) <= rowHalfWidth) {
      return shadows.opacity;
    }
  }
  return 0;
}

// A hidden canvas to draw one model on, made once and grown when a bigger model needs it.
let modelCanvas = null;
// A number for each model, for the name of its cached picture: two seasons can have a model with the
// same name, like the bench.
const modelNumbers = new WeakMap();
let modelCount = 0;

// The still part of a model, cached like the trees of a scene (see drawCached in canvas.js).
function getStillModelCanvas(model, colors, area) {
  if (!modelNumbers.has(model)) {
    modelCount++;
    modelNumbers.set(model, modelCount);
  }
  const drawStill = () => {
    ctx.save();
    ctx.translate(model.offsetX, model.offsetY);
    model.draw(colors);
    ctx.restore();
  };
  const name = "cloud-shade-" + modelNumbers.get(model);
  return getCachedCanvas(name, [colors, area], drawStill, area);
}

// Draws a model on the hidden canvas, over area (in grid steps), the same way the scene draws it.
function drawModelOnCanvas(model, colors, time, sky, area) {
  if (modelCanvas === null) {
    modelCanvas = document.createElement("canvas");
  }
  const width = area.width * PIXELS_PER_STEP;
  const height = area.height * PIXELS_PER_STEP;
  if (modelCanvas.width < width || modelCanvas.height < height) {
    modelCanvas.width = Math.max(modelCanvas.width, width);
    modelCanvas.height = Math.max(modelCanvas.height, height);
  }
  const modelCtx = modelCanvas.getContext("2d");
  modelCtx.setTransform(1, 0, 0, 1, 0, 0);
  modelCtx.clearRect(0, 0, modelCanvas.width, modelCanvas.height);
  modelCtx.setTransform(
    PIXELS_PER_STEP,
    0,
    0,
    PIXELS_PER_STEP,
    -area.x * PIXELS_PER_STEP,
    -area.y * PIXELS_PER_STEP,
  );
  drawWith(modelCtx, () => {
    ctx.drawImage(
      getStillModelCanvas(model, colors, area),
      area.x,
      area.y,
      area.width,
      area.height,
    );
    if (model.drawEachFrame !== null) {
      ctx.save();
      ctx.translate(model.offsetX, model.offsetY);
      model.drawEachFrame(colors, time, sky);
      ctx.restore();
    }
  });
  return modelCtx;
}

// Shades the front models of a scene that stand in a cloud shadow. Each one is drawn again on a hidden
// canvas, and only its pixels in the shade are kept, in the shadow color ("source-in"). That is laid
// over the scene as see-through as the shadow on the ground, so see-through parts like smoke only get
// a bit darker. A standing part is shaded from its top down to its foot, across the width of the oval
// at its foot. A flat part, like the path, only where the oval lies on it.
export function shadeModelsInCloudShadows(models, colors, time, sky) {
  const shadows = getCloudShadows(sky, time);
  if (shadows.ovals.length === 0) {
    return;
  }
  for (const model of models) {
    if (model.layer !== "front" || !isShownAtPlace(model)) {
      continue;
    }
    const left = model.box.left + model.offsetX;
    const right = left + model.box.width;
    const footY = model.box.top + model.box.height + model.offsetY;
    const shades = [];
    for (const oval of shadows.ovals) {
      if (model.isFlat) {
        if (oval.centerX + oval.halfWidth > left && oval.centerX - oval.halfWidth < right) {
          shades.push(oval);
        }
        continue;
      }
      const rowHalfWidth = getRowHalfWidth(oval, footY);
      if (rowHalfWidth === null) {
        continue;
      }
      const shadeLeft = Math.max(left - MODEL_MARGIN, oval.centerX - rowHalfWidth);
      const shadeRight = Math.min(right + MODEL_MARGIN, oval.centerX + rowHalfWidth);
      if (shadeLeft < shadeRight) {
        shades.push({ left: shadeLeft, right: shadeRight });
      }
    }
    if (shades.length === 0) {
      continue;
    }
    const area = {
      x: toFinePixel(left - MODEL_MARGIN),
      y: toFinePixel(model.box.top + model.offsetY - MODEL_MARGIN),
      width: toFinePixel(model.box.width + 2 * MODEL_MARGIN),
      height: toFinePixel(model.box.height + 2 * MODEL_MARGIN),
    };
    const modelCtx = drawModelOnCanvas(model, colors, time, sky, area);
    drawWith(modelCtx, () => {
      ctx.beginPath();
      for (const shade of shades) {
        if (model.isFlat) {
          addOvalToPath(shade);
        } else {
          const shadeLeft = toFinePixel(shade.left);
          ctx.rect(shadeLeft, area.y, toFinePixel(shade.right) - shadeLeft, footY - area.y);
        }
      }
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = SHADOW_COLOR;
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    });
    ctx.globalAlpha = shadows.opacity;
    ctx.drawImage(
      modelCanvas,
      0,
      0,
      area.width * PIXELS_PER_STEP,
      area.height * PIXELS_PER_STEP,
      area.x,
      area.y,
      area.width,
      area.height,
    );
    ctx.globalAlpha = 1;
  }
}
