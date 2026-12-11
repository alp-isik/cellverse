// A model is one part of a scene, like a tree or a bench, as its own object.
// It knows its name, its box (the area it covers) and how to draw itself.

import { ctx } from "./canvas.js";

// name: different for each model in a season, because the cloud shade caches each model by its name
// (see cloud-shadows.js).
// box: { left, top, width, height } in grid steps. The people and the cloud shade use it.
// draw: a function (colors) that draws the part at its own place.
// layer: "far" or "front". A season draws its models in layers, with other parts between them:
// first the far layer (like the far forest), then the land, then the front layer (like the big trees).
// drawEachFrame: for the parts of the model that move, like a swaying pine or chimney smoke.
// A function (colors, time, sky), or null. The season calls drawModelsEachFrame after its cached land.
// isFlat: set it to true on a part that lies flat on the ground, like a path. The people walk over it,
// not behind it (see drawPartsInFrontOfPeople in people.js).
// fitsPlace: set it on a part that grows only at some places, like a palm. A function () that returns
// true when the part shows at the shown place. A part that does not show is not drawn.
export function makeModel(name, box, draw, layer = "front", drawEachFrame = null) {
  return {
    name,
    box,
    draw,
    layer,
    drawEachFrame,
    isFlat: false,
    fitsPlace: null,
  };
}

// True when the model shows at the shown place (see fitsPlace in makeModel).
export function isShownAtPlace(model) {
  if (model.fitsPlace === null || model.fitsPlace()) {
    return true;
  }
  return false;
}

// Draws the models of one layer, in list order. A season does this in its cached land.
// save and restore keep a change to the canvas state in one model from reaching the next one.
export function drawModels(models, colors, layer) {
  models.forEach((model) => {
    if (model.layer === layer && isShownAtPlace(model)) {
      ctx.save();
      model.draw(colors);
      ctx.restore();
    }
  });
}

// Draws the moving parts of the models of one layer that have them, in list order.
// A season does this in every frame.
export function drawModelsEachFrame(models, colors, time, sky, layer) {
  models.forEach((model) => {
    if (model.layer === layer && model.drawEachFrame !== null && isShownAtPlace(model)) {
      ctx.save();
      model.drawEachFrame(colors, time, sky);
      ctx.restore();
    }
  });
}

// A draw function for a model that has only moving parts, so nothing goes in the cached land.
export function drawNothing() {}
