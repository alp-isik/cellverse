// A model is one part of a scene, like a tree or a bench, as its own object.
// It knows its name, its box (the area it covers, for clicks) and how to draw itself.
// offsetX and offsetY move it away from the place where its draw function puts it.

import { ctx } from "./canvas.js";

// A season draws its models in layers, with other parts between them: first the far layer
// (like the far forest), then the land, then the front layer (like the big trees).
export const MODEL_LAYERS = ["far", "front"];

// name: different for each model in a season, because the edit mode saves the moved places by name.
// box: { left, top, width, height } in grid steps.
// draw: a function (colors) that draws the part at its own place.
// layer: "far" or "front" (see MODEL_LAYERS).
// drawEachFrame: for the parts of the model that move, like a swaying pine or chimney smoke.
// A function (colors, time, sky), or null. The season calls drawModelsEachFrame after its cached land.
// makeVariant: set it on a model whose copies should look different, like a tree with other leaves.
// A function (variant) that returns { box, draw, drawEachFrame } for the same kind of part at the same
// place. The same variant number must give the same look, so a saved copy looks the same after a reload.
// isFlat: set it to true on a part that lies flat on the ground, like a path. The people walk over it,
// not behind it (see drawPartsInFrontOfPeople in people.js).
// fitsPlace: set it on a part that grows only at some places, like a palm. A function () that returns
// true when the part shows at the shown place. A part that does not show is not drawn and cannot be
// picked in the edit mode.
export function makeModel(name, box, draw, layer = "front", drawEachFrame = null) {
  return {
    name,
    box,
    draw,
    layer,
    drawEachFrame,
    makeVariant: null,
    isFlat: false,
    fitsPlace: null,
    offsetX: 0,
    offsetY: 0,
  };
}

// True when the model shows at the shown place (see fitsPlace in makeModel).
export function isShownAtPlace(model) {
  if (model.fitsPlace === null || model.fitsPlace()) {
    return true;
  }
  return false;
}

// The model picked in the edit mode, or null. It skips its normal turn and is drawn last,
// on top of everything (see drawPickedModel). edit.js sets it with setPickedModel.
let pickedModel = null;

export function setPickedModel(model) {
  pickedModel = model;
}

// Draws the models of one layer, in list order. A season does this in its cached land.
export function drawModels(models, colors, layer) {
  models.forEach((model) => {
    if (model.layer === layer && model !== pickedModel && isShownAtPlace(model)) {
      ctx.save();
      ctx.translate(model.offsetX, model.offsetY);
      model.draw(colors);
      ctx.restore();
    }
  });
}

// Draws the moving parts of the models of one layer that have them, in list order.
// A season does this in every frame.
export function drawModelsEachFrame(models, colors, time, sky, layer) {
  models.forEach((model) => {
    if (
      model.layer === layer &&
      model.drawEachFrame !== null &&
      model !== pickedModel &&
      isShownAtPlace(model)
    ) {
      ctx.save();
      ctx.translate(model.offsetX, model.offsetY);
      model.drawEachFrame(colors, time, sky);
      ctx.restore();
    }
  });
}

// Draws the picked model on top of everything, if it is one of these models.
// A season does this last, in every frame.
export function drawPickedModel(models, colors, time, sky) {
  if (pickedModel === null || !models.includes(pickedModel)) {
    return;
  }
  ctx.save();
  ctx.translate(pickedModel.offsetX, pickedModel.offsetY);
  pickedModel.draw(colors);
  if (pickedModel.drawEachFrame !== null) {
    pickedModel.drawEachFrame(colors, time, sky);
  }
  ctx.restore();
}

// A draw function for a model that has only moving parts, so nothing goes in the cached land.
export function drawNothing() {}

// The box of a model where it stands now, with its offset.
export function getModelBox(model) {
  return {
    left: model.box.left + model.offsetX,
    top: model.box.top + model.offsetY,
    width: model.box.width,
    height: model.box.height,
  };
}

export function isPointInBox(point, box) {
  if (point.x < box.left || point.x > box.left + box.width) {
    return false;
  }
  if (point.y < box.top || point.y > box.top + box.height) {
    return false;
  }
  return true;
}
