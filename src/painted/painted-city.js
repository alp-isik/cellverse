// The city of the place behind the forest of a painted view: the skyline and the landmarks of the drawn scenes (see
// world/city/skyline.js), in the light of the hour. The painted view lays its own air and mist over them.

import { HEIGHT, HORIZON_Y, WIDTH, getCachedCanvas } from "../world/drawing/canvas.js";
import { drawSkyline, getSkylineName } from "../world/city/skyline.js";
import { tintForSky } from "../world/world-view.js";

// The buildings take some of the color of the far mountains.
const DAY_COLORS = { farMountain: "#93b2cc" };
// How much of the air at the horizon lies before the city, when the view does not say it.
const HAZE = 0.3;
// The skyline stands one step above the horizon of the drawn scenes.
const DRAWN_ROW = HORIZON_Y - 1;

// Gives { picture, version, haze } for scene.js, or null for a place with no city and no landmark. The picture has 1
// pixel for each unit of the view, and the city stands in it on the row of view.city. skyColors: the sky with the weather
// in it, like for a drawn scene.
export function getPaintedCity(view, skyColors) {
  const name = getSkylineName();
  if (name === "") {
    return null;
  }
  const colors = tintForSky(DAY_COLORS, skyColors);
  const area = { x: 0, y: DRAWN_ROW - view.city.row / 2, width: WIDTH, height: HEIGHT };
  return {
    picture: getCachedCanvas("painted city", colors, (own) => drawSkyline(own), area),
    version: [name, colors.skyTint, colors.skyTintAmount, colors.nightShare].join(" "),
    haze: view.city.haze ?? HAZE,
  };
}
