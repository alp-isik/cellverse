// The world view: draws the sky and the seasons and joins the camera shows (see camera.js).
// The sky, each season and each join are drawn on their own hidden canvas (a layer), 30 or 60 times
// per second (see frame-rate.js). While the camera moves, the layers are put together
// at the screen's own frame rate, so the slide looks smooth.

import {
  SCENE_MARGIN,
  WIDTH,
  drawLayerAt,
  drawOnLayer,
  makeLayer,
  setWorldOffsetX,
  toFinePixel,
} from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { SCENES } from "./scenes.js";
import { drawJoin } from "./joins.js";
import { JOIN_WIDTH, WORLD_SPACING } from "./layout.js";
import { isStrongWind } from "../weather/wind.js";
import { addSettledSnow } from "../weather/snow.js";
import { addFrost } from "../weather/frost.js";
import { getWeatherLook } from "../weather/weather.js";
import { drawPathLights, drawPuddleRings, drawPuddles } from "../drawing/walk-path.js";
import { drawPartsInFrontOfPeople, drawPeople } from "../life/people.js";
import { shadeModelsInCloudShadows } from "../weather/cloud-shadows.js";
import { getRingIndex, getSceneAt } from "./camera.js";

export const skyLayer = makeLayer();

// One layer for each season and each join. A layer is made the first time its piece shows.
const pieceLayers = {};

// Where a season stands in the world, for its mountains. It is the same for a season every time
// around the world, so its cached land never has to change.
function getSeasonWorldX(index) {
  return getRingIndex(index) * WORLD_SPACING;
}

// How dark it is, from 0 (day) to 1 (night), for lights in the cached land, like the windows of the
// skyline (see skyline.js). It is rounded to tenths, so the cached land is not drawn again in every frame.
function getNightShare(skyColors) {
  return Math.round(skyColors.starBrightness * 10) / 10;
}

// The colors a scene is drawn in now: its own, with settled snow and frost, tinted for the time of
// day, and what its parts need to know: how dark it is, the wind, and the sky tint. A season and a
// join both use it, so a part looks the same in both.
function getShownColors(scene, skyColors) {
  // Settled snow and frost go on before the night tint, so the night darkens them too.
  const seasonColors = addFrost(
    addSettledSnow(scene.colors, scene.groundColorNames),
    scene.frostColorNames,
  );
  const colors = tintColors(seasonColors, skyColors.tint, skyColors.tintAmount);
  colors.nightShare = getNightShare(skyColors);
  colors.isStrongWind = isStrongWind();
  // A part with its own colors, like a farm or a tree from another season, tints them with these (see
  // getSeasonColorsLike in scenes.js). The colors are the key of the cached land, so the amount is
  // rounded: a tiny change in it must not draw the land again in every frame.
  colors.skyTint = skyColors.tint;
  colors.skyTintAmount = Math.round(skyColors.tintAmount * 100) / 100;
  return colors;
}

// The sky of a piece (a season or a join) at offsetX on the screen. The sun or moon stays in the sky,
// so on the piece it stands offsetX further left.
function getPieceSky(view, offsetX) {
  const lightPosition = { x: view.lightPosition.x - offsetX, y: view.lightPosition.y };
  return { colors: view.skyColors, lightPosition, offsetX };
}

// Draws a season's scene on its layer. offsetX is where the scene is on the screen right now.
// The sun and moon stay in the sky, so their reflection on the water moves with the scene.
function drawSeasonPiece(index, offsetX, view) {
  const sceneName = getSceneAt(index);
  const scene = SCENES[sceneName];
  const groundColors = getShownColors(scene, view.skyColors);
  setWorldOffsetX(getSeasonWorldX(index));
  const sceneSky = getPieceSky(view, offsetX);
  scene.draw(groundColors, view.time, sceneSky);
  shadeModelsInCloudShadows(sceneName, scene.models, groundColors, view.time, sceneSky);
  drawPathLights(groundColors);
  if (getWeatherLook().rain > 0) {
    if (scene.hasPuddlesAlways !== true) {
      drawPuddles(groundColors);
    }
    drawPuddleRings(groundColors, view.time);
  }
  // The people walk at the front, behind only the parts that stand in front of their path (see people.js).
  drawPeople(scene.season, sceneName, view.time, sceneSky);
  drawPartsInFrontOfPeople(sceneName, scene.models, groundColors, view.time, sceneSky);
  setWorldOffsetX(0);
}

// Draws the join after the season at index on its layer. offsetX is where the join is on the screen
// right now, so its reflection stands under the sun or moon.
function drawJoinPiece(index, offsetX, view) {
  const leftSceneName = getSceneAt(index);
  const rightSceneName = getSceneAt(index + 1);
  const leftScene = SCENES[leftSceneName];
  const rightScene = SCENES[rightSceneName];
  const leftColors = getShownColors(leftScene, view.skyColors);
  const rightColors = getShownColors(rightScene, view.skyColors);
  // The right season's world x is one spacing after the left one's, also where the world goes around,
  // so the mountains of both sides line up.
  const leftWorldX = getSeasonWorldX(index);
  const sky = getPieceSky(view, offsetX);
  drawJoin(
    leftSceneName,
    rightSceneName,
    leftColors,
    rightColors,
    view.time,
    leftWorldX,
    leftWorldX + WORLD_SPACING,
    sky,
  );
  // The people of both seasons walk on into the join, so they do not vanish at a season's edge.
  // The left season's x is WIDTH more than the join's x, and the right season's JOIN_WIDTH less.
  drawPeople(leftScene.season, leftSceneName, view.time, sky, -WIDTH);
  drawPeople(rightScene.season, rightSceneName, view.time, sky, JOIN_WIDTH);
}

// Returns the layer of a piece (a season or a join), drawn in this round.
// A piece that just came into view is drawn now.
function getPieceLayer(piece, offsetX, view) {
  if (pieceLayers[piece.name] === undefined) {
    pieceLayers[piece.name] = makeLayer();
  }
  const layer = pieceLayers[piece.name];
  if (layer.drawnInRound !== view.round) {
    drawOnLayer(layer, () => {
      if (piece.isJoin) {
        drawJoinPiece(piece.index, offsetX, view);
      } else {
        drawSeasonPiece(piece.index, offsetX, view);
      }
    });
    layer.drawnInRound = view.round;
  }
  return layer;
}

// The seasons and joins near the camera. The joins come first, so the trees at the edge of a season
// show over the join next to it.
function getPiecesNear(firstIndex) {
  const pieces = [];
  for (let index = firstIndex - 1; index <= firstIndex + 1; index++) {
    const name = getSceneAt(index) + "-" + getSceneAt(index + 1);
    pieces.push({
      name: name,
      isJoin: true,
      index: index,
      worldX: index * WORLD_SPACING + WIDTH,
      width: JOIN_WIDTH,
    });
  }
  for (let index = firstIndex - 1; index <= firstIndex + 1; index++) {
    pieces.push({
      name: getSceneAt(index),
      isJoin: false,
      index: index,
      worldX: index * WORLD_SPACING,
      width: WIDTH,
    });
  }
  return pieces;
}

// Puts the sky and the part of the world the camera shows on the screen. view holds skyColors, time,
// lightPosition and round, which counts how often the layers were drawn.
export function drawWorld(position, view) {
  // The camera's left edge in the world, rounded to whole fine pixels, so the pieces stay sharp.
  const cameraX = toFinePixel(position * WORLD_SPACING);
  drawLayerAt(skyLayer, 0);

  getPiecesNear(Math.floor(cameraX / WORLD_SPACING)).forEach((piece) => {
    const offsetX = piece.worldX - cameraX;
    // Skip a piece that is not on the screen. A season's layer has SCENE_MARGIN on both sides, where
    // the trees at its edges reach over the join next to it. So a season stays until its margins are
    // off the screen too, or its edge trees would vanish in view. A join's margin never shows,
    // because the seasons cover it, so a join goes as soon as its own strip is off the screen.
    // That saves about 7 ms per frame while the camera stands on a season.
    let margin = SCENE_MARGIN;
    if (piece.isJoin) {
      margin = 0;
    }
    if (offsetX - margin >= WIDTH || offsetX + piece.width + margin <= 0) {
      return;
    }
    drawLayerAt(getPieceLayer(piece, offsetX, view), offsetX);
  });
}
