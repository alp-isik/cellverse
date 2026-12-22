// What most scenes draw between their water and their animals, in the same order.

import { WIDTH, drawCached } from "../drawing/canvas.js";
import { drawModels, drawModelsEachFrame } from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import { drawHaze } from "../weather/haze.js";

// The land of the scene sceneName, the haze of a hot day, the cloud shadows on the ground, and then the
// models in front (the trees, the bench), which cover the shadows. drawLand(dayColors) draws all that
// does not move. The land and the still models are cached. The moving parts, like a palm, or a leafy
// tree in a strong wind, are drawn in every frame.
export function drawLandAndModels(sceneName, colors, time, sky, drawLand, models) {
  drawCached(sceneName, colors, drawLand);
  drawHaze(colors);
  drawCloudShadows(sky, time, WIDTH);
  drawCached(sceneName + "-trees", colors, (dayColors) => drawModels(models, dayColors, "front"));
  drawModelsEachFrame(models, colors, time, sky, "front");
}
