// A model is one part of a scene, like a tree or a bench, as its own object.
// It knows its name, its box (the area it covers, for clicks later) and how to draw itself.
// offsetX and offsetY move it away from the place where its draw function puts it.

// box: { left, top, width, height } in grid steps.
// draw: a function (colors) that draws the part at its own place.
function makeModel(name, box, draw) {
  return { name, box, draw, offsetX: 0, offsetY: 0 };
}

function drawModel(model, colors) {
  ctx.save();
  ctx.translate(model.offsetX, model.offsetY);
  model.draw(colors);
  ctx.restore();
}

function drawModels(models, colors) {
  models.forEach((model) => drawModel(model, colors));
}
