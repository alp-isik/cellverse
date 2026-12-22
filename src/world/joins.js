// The strips between two scenes ("joins"). The camera passes one when it moves from a scene to the next.
// A join is made by itself from the two scenes around it: each scene's mountains, water and ground
// go on into the strip from its own side, and the two fade into each other across it.
// The edge where the ground starts is one line for both sides. It bends from the left scene's edge
// to the right scene's edge, so no second, faded edge shows. The edge where the water starts does
// the same: a lake narrows into a river, or ends in a shore where the next scene has fields.
// Summer has open sea at the horizon. In a join with summer, the other scene's mountains and far shore
// are not faded. They end at a coast: the mountains sink into the sea, and the far shore ends.
// The sun or moon shines on the water of the join too, but not on its land (drawJoinReflection).
// Rain rings land on its water too (drawJoinRainRings). Both fade out toward the frozen winter lake.
// Two trees stand in it: a tree of the left scene on the left, and one of the right scene on the right
// (join-trees.js). Next to summer, a scene can draw more on its coast (drawCoast in scene-table.js).

import {
  FINE_PIXEL,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  drawCached,
  drawLayerStrip,
  drawOnLayer,
  getCachedCanvas,
  makeLayer,
  setWorldOffsetX,
  toFinePixel,
} from "./drawing/canvas.js";
import { easeInOut, pseudoRandom } from "../core/math.js";
import { SHORE_OVERHANG } from "./plants/far-forest.js";
import { drawReflection } from "./land/water.js";
import { ISLAND_RIGHT } from "./scenes/summer/lighthouse-island.js";
import { SCENES } from "./scenes/scene-table.js";
import { drawBoatOnPiece } from "./scenes/summer/sailboat.js";
import { getWeatherLook } from "./weather/weather.js";
import { drawRainRings } from "./weather/rain.js";
import { drawCloudShadows } from "./weather/cloud-shadows.js";
import { drawFarFields } from "./land/far-fields.js";
import { drawJoinHaze } from "./weather/haze.js";
import { JOIN_WIDTH, LAND_REACH_TO_OPEN_SEA } from "./layout.js";
import { drawJoinTrees } from "./join-trees.js";

// Each side of a join is drawn here first, so it can fade out before the two sides are put together.
const joinLeftLayer = makeLayer();
const joinRightLayer = makeLayer();

// On summer's right side, summer's island reaches into the join and ends there (ISLAND_RIGHT in
// lighthouse-island.js). The land of the next scene starts where the island ends, so the island runs
// on into it.
const ISLAND_END_X = ISLAND_RIGHT - WIDTH;
// Next to summer, the far shore gets a sand beach like summer's island. It thins out over this
// length away from the coast, into the scene's own shore, in grid steps.
const BEACH_LENGTH = 60;
// How wide the slope is where the mountains rise from the sea, in grid steps.
const MOUNTAIN_RISE_WIDTH = 70;

// Returns the y where the ground starts at joinX (in grid steps from the join's left edge).
// It goes from the left scene's edge to the right scene's edge, slowly at both ends,
// so it meets each scene's own edge without a bend.
function getJoinGroundTopY(leftSceneName, rightSceneName, time, joinX) {
  const share = easeInOut(joinX / JOIN_WIDTH);
  const leftY = SCENES[leftSceneName].getGroundTopY(WIDTH + joinX, time);
  const rightY = SCENES[rightSceneName].getGroundTopY(joinX - JOIN_WIDTH, time);
  return toFinePixel(leftY + (rightY - leftY) * share);
}

// Returns the y where the water starts at joinX, from the left scene's to the right scene's, like
// the ground edge (see getJoinGroundTopY). It is never below the ground edge.
function getJoinWaterTopY(leftSceneName, rightSceneName, time, joinX, groundTopY) {
  const share = easeInOut(joinX / JOIN_WIDTH);
  const leftY = SCENES[leftSceneName].getWaterTopY(WIDTH + joinX, time);
  const rightY = SCENES[rightSceneName].getWaterTopY(joinX - JOIN_WIDTH, time);
  return Math.min(groundTopY, toFinePixel(leftY + (rightY - leftY) * share));
}

// Makes a side of the join fade across it. fromOpacity is how solid it is at the left edge,
// toOpacity at the right edge. The fade is slow at both edges, so they match the scenes next to them.
function fadeJoinSide(layer, fromOpacity, toOpacity) {
  const fade = layer.ctx.createLinearGradient(0, 0, JOIN_WIDTH, 0);
  for (let step = 0; step <= 8; step++) {
    const share = step / 8;
    const opacity = fromOpacity + (toOpacity - fromOpacity) * easeInOut(share);
    fade.addColorStop(share, `rgba(0, 0, 0, ${opacity})`);
  }
  // "destination-in" keeps the drawing only as solid as the gradient.
  layer.ctx.globalCompositeOperation = "destination-in";
  layer.ctx.fillStyle = fade;
  // Only the join strip is used (see drawLayerStrip), so the fade covers only the strip.
  layer.ctx.fillRect(0, 0, JOIN_WIDTH, WORLD_HEIGHT);
  layer.ctx.globalCompositeOperation = "source-over";
}

// Runs drawPart in a side's own x, moved by side.shiftX so it lands on the join.
// side.worldX places the side's mountains in the world.
function drawInSidePlace(side, drawPart) {
  setWorldOffsetX(side.worldX);
  ctx.save();
  ctx.translate(side.shiftX, 0);
  drawPart();
  ctx.restore();
  setWorldOffsetX(0);
}

// Draws one side of a join on its layer: the scene's base, from side.baseFromX in the scene's own x.
// getGroundTopY and getWaterTopY give the shared ground and water edges at a join x. Above the water
// edge, the side's fields (see far-fields.js). withFarLand adds the mountains and the far shore, so
// they fade with the side.
function drawJoinSide(side, time, getGroundTopY, getWaterTopY, withFarLand) {
  const scene = SCENES[side.sceneName];
  const toX = side.baseFromX + JOIN_WIDTH;
  const drawSide = () =>
    drawInSidePlace(side, () => {
      // The base draws in the scene's own x. Adding shiftX turns that into the join x.
      const getSideTopY = (x) => getGroundTopY(x + side.shiftX);
      const getSideWaterTopY = (x) => getWaterTopY(x + side.shiftX);
      scene.drawBase(side.colors, time, side.baseFromX, toX, getSideTopY, getSideWaterTopY);
      if (hasFieldsInJoin(getWaterTopY)) {
        drawFarFields(side.colors, side.baseFromX, toX, getSideWaterTopY, getSideTopY);
      }
      if (withFarLand) {
        scene.drawFarLand(side.colors, side.baseFromX, toX);
      }
    });
  drawOnLayer(side.layer, drawSide);
}

// True when the water edge of a join goes below the horizon somewhere, so fields show above it.
function hasFieldsInJoin(getWaterTopY) {
  for (let x = 0; x <= JOIN_WIDTH; x += 4) {
    if (getWaterTopY(x) > HORIZON_Y) {
      return true;
    }
  }
  return false;
}

// The sand beach on the far shore near summer, on the bottom row of the shore (see drawShoreForest).
// It starts at the end of the shore rows at the coast and thins out away from it. In join x.
function drawBeachNearSea(sandColor, coastX, isLandOnLeft) {
  ctx.fillStyle = sandColor;
  for (let distance = 0; distance < BEACH_LENGTH; distance += FINE_PIXEL) {
    let x = coastX - SHORE_OVERHANG + distance;
    if (isLandOnLeft) {
      x = coastX + SHORE_OVERHANG - FINE_PIXEL - distance;
    }
    // pseudoRandom leaves out more and more of the sand, the same pixels in every frame.
    if (pseudoRandom(x, 9) > distance / BEACH_LENGTH) {
      ctx.fillRect(x, HORIZON_Y - 1, FINE_PIXEL, 1);
    }
  }
}

// In a join with summer: the other scene's mountains and far shore, solid, up to the coast.
// The mountains rise from the coast over MOUNTAIN_RISE_WIDTH. landSide is the side that is not summer.
// Near the sea, the far shore gets a beach in seaColors.islandSand, the sand of summer's island.
function drawFarLandToSea(landSide, seaColors, isLandOnLeft) {
  // The coast and the land, in join x.
  let coastX = LAND_REACH_TO_OPEN_SEA;
  let landFromX = 0;
  let landToX = coastX;
  if (!isLandOnLeft) {
    // The far shore's rows reach SHORE_OVERHANG (8 steps) before the coast. With the coast 2 steps
    // after the island's end, the beach overlaps the end of the island's sand line, at the same
    // height, so the beach runs on. The first tree tops touch the island's last ones.
    coastX = ISLAND_END_X + 2;
    landFromX = coastX;
    landToX = JOIN_WIDTH;
  }
  const getHeightShare = (joinX) => {
    let distanceFromCoast = joinX - coastX;
    if (isLandOnLeft) {
      distanceFromCoast = coastX - joinX;
    }
    return easeInOut(Math.min(1, Math.max(0, distanceFromCoast / MOUNTAIN_RISE_WIDTH)));
  };

  // The far land does not move, so it is drawn once and cached.
  const dayParts = { land: landSide.colors.dayColors, sand: seaColors.dayColors.islandSand };
  drawCached(
    landSide.cacheName + "-far-land",
    makeCacheColors(landSide.colors, dayParts),
    (day) => {
      drawInSidePlace(landSide, () => {
        // The far land draws in the scene's own x. Subtracting shiftX turns a join x into it.
        const getSideHeightShare = (x) => getHeightShare(x + landSide.shiftX);
        const fromX = landFromX - landSide.shiftX;
        const toX = landToX - landSide.shiftX;
        SCENES[landSide.sceneName].drawFarLand(day.land, fromX, toX, getSideHeightShare);
      });
      drawBeachNearSea(day.sand, coastX, isLandOnLeft);
    },
  );
}

// The colors for a cache of the join that draws with the colors of both sides: dayParts holds the
// day colors it needs, and the tint comes from shownColors, the same on both sides. So the cache draws
// in day colors and lays the tint over the copy (see getCachedCanvas in canvas.js).
function makeCacheColors(shownColors, dayParts) {
  return {
    skyTint: shownColors.skyTint,
    skyTintAmount: shownColors.skyTintAmount,
    nightShare: shownColors.nightShare,
    dayColors: dayParts,
  };
}

// The reflection of the sun or moon on the water of the join, only above the shared ground edge.
// It is as strong as the sides that have one: it fades out toward the frozen winter lake.
function drawJoinReflection(leftSceneName, rightSceneName, sky, time, getGroundTopY, getWaterTopY) {
  const rightShare = easeInOut(Math.min(1, Math.max(0, sky.lightPosition.x / JOIN_WIDTH)));
  let strength = 0;
  if (SCENES[leftSceneName].hasReflection) {
    strength += 1 - rightShare;
  }
  if (SCENES[rightSceneName].hasReflection) {
    strength += rightShare;
  }
  if (strength === 0) {
    return;
  }

  ctx.save();
  clipToJoinWater(getGroundTopY, getWaterTopY);
  ctx.globalAlpha = strength;
  drawReflection(sky, HORIZON_Y, WORLD_HEIGHT, time, 0, JOIN_WIDTH);
  ctx.restore();
}

// A clip keeps the drawing inside a shape: here the water of the join, from the shared water edge
// down to the shared ground edge. Call ctx.save() before it and ctx.restore() after the drawing.
function clipToJoinWater(getGroundTopY, getWaterTopY) {
  ctx.beginPath();
  ctx.moveTo(0, getWaterTopY(0));
  for (let x = FINE_PIXEL; x <= JOIN_WIDTH; x += FINE_PIXEL) {
    ctx.lineTo(x, getWaterTopY(x));
  }
  for (let x = JOIN_WIDTH; x >= 0; x -= FINE_PIXEL) {
    ctx.lineTo(x, getGroundTopY(x));
  }
  ctx.closePath();
  ctx.clip();
}

// The rain rings of a join are drawn here first, so they can fade out toward the frozen winter lake.
const joinRainLayer = makeLayer();

// Rain rings on the water of the join, only above the shared ground edge. A side with ice
// (hasReflection is false) has none, so the rings fade out toward it.
function drawJoinRainRings(leftSceneName, rightSceneName, sky, time, getGroundTopY, getWaterTopY) {
  if (getWeatherLook().rain === 0) {
    return;
  }
  let leftOpacity = 0;
  if (SCENES[leftSceneName].hasReflection) {
    leftOpacity = 1;
  }
  let rightOpacity = 0;
  if (SCENES[rightSceneName].hasReflection) {
    rightOpacity = 1;
  }
  if (leftOpacity === 0 && rightOpacity === 0) {
    return;
  }

  // The rings spread over the water down to the shore, like on summer's sea (see summer.js).
  drawOnLayer(joinRainLayer, () => drawRainRings(HORIZON_Y, SHORE_Y, time, sky));
  fadeJoinSide(joinRainLayer, leftOpacity, rightOpacity);
  ctx.save();
  clipToJoinWater(getGroundTopY, getWaterTopY);
  drawLayerStrip(joinRainLayer, JOIN_WIDTH);
  ctx.restore();
}

// Draws the join between two scenes on the current canvas, with its left edge at x = 0.
// leftWorldX and rightWorldX are where the two scenes stand in the world, for their mountains.
// sky holds the sky colors and where the sun or moon is, in join x.
export function drawJoin(
  leftSceneName,
  rightSceneName,
  leftColors,
  rightColors,
  time,
  leftWorldX,
  rightWorldX,
  sky,
) {
  const joinName = leftSceneName + "-" + rightSceneName;
  // The left scene goes on past its right edge, so its x runs from WIDTH to WIDTH + JOIN_WIDTH here.
  const leftSide = {
    layer: joinLeftLayer,
    cacheName: joinName + "-left",
    sceneName: leftSceneName,
    colors: leftColors,
    worldX: leftWorldX,
    baseFromX: WIDTH,
    shiftX: -WIDTH,
  };
  // The right scene goes on before its left edge, so its x runs from -JOIN_WIDTH to 0 here.
  const rightSide = {
    layer: joinRightLayer,
    cacheName: joinName + "-right",
    sceneName: rightSceneName,
    colors: rightColors,
    worldX: rightWorldX,
    baseFromX: -JOIN_WIDTH,
    shiftX: JOIN_WIDTH,
  };

  const getGroundTopY = (joinX) => getJoinGroundTopY(leftSceneName, rightSceneName, time, joinX);
  const getWaterTopY = (joinX) =>
    getJoinWaterTopY(leftSceneName, rightSceneName, time, joinX, getGroundTopY(joinX));
  // The shared edge moves when one side moves, like the tide on the beach. Then both sides move.
  const isMoving = SCENES[leftSceneName].isBaseMoving || SCENES[rightSceneName].isBaseMoving;
  // When both scenes have far land, their mountains stand in the same places, so they can fade.
  const isNextToSea =
    SCENES[leftSceneName].drawFarLand === null || SCENES[rightSceneName].drawFarLand === null;
  const drawBothSides = (leftSideColors, rightSideColors) => {
    const withFarLand = !isNextToSea;
    drawJoinSide(
      { ...leftSide, colors: leftSideColors },
      time,
      getGroundTopY,
      getWaterTopY,
      withFarLand,
    );
    drawJoinSide(
      { ...rightSide, colors: rightSideColors },
      time,
      getGroundTopY,
      getWaterTopY,
      withFarLand,
    );
    // "lighter" adds the two faded sides together, so in the middle each one shows by half.
    // Where only one side has something, like mountains, it fades out with its side.
    fadeJoinSide(joinLeftLayer, 1, 0);
    fadeJoinSide(joinRightLayer, 0, 1);
    // The side layers are finished, so they paint also in the pass of a cache layer, where other
    // parts erase (see drawWith in canvas.js).
    const composite = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "source-over";
    drawLayerStrip(joinLeftLayer, JOIN_WIDTH);
    ctx.globalCompositeOperation = "lighter";
    drawLayerStrip(joinRightLayer, JOIN_WIDTH);
    ctx.globalCompositeOperation = composite;
  };
  if (isMoving) {
    drawBothSides(leftColors, rightColors);
  } else {
    // A join whose edge does not move looks the same until its colors change, so the faded and
    // added sides are drawn once and cached: the fade costs the most of a join (npm run speed).
    const joinArea = { x: 0, y: 0, width: JOIN_WIDTH, height: WORLD_HEIGHT };
    const dayParts = {
      left: leftColors.dayColors,
      right: rightColors.dayColors,
      leftWorldX,
      rightWorldX,
    };
    const bothSides = getCachedCanvas(
      joinName + "-sides",
      makeCacheColors(leftColors, dayParts),
      (day) => drawBothSides(day.left, day.right),
      joinArea,
    );
    ctx.drawImage(bothSides, 0, 0, JOIN_WIDTH, WORLD_HEIGHT);
  }

  drawJoinReflection(leftSceneName, rightSceneName, sky, time, getGroundTopY, getWaterTopY);
  drawJoinRainRings(leftSceneName, rightSceneName, sky, time, getGroundTopY, getWaterTopY);
  // The join starts where the left scene ends in the world.
  drawBoatOnPiece(leftWorldX + WIDTH, time, sky);

  if (SCENES[rightSceneName].drawFarLand === null) {
    drawFarLandToSea(leftSide, rightColors, true);
    if (SCENES[leftSceneName].drawCoast !== null) {
      SCENES[leftSceneName].drawCoast(leftColors, sky);
    }
  } else if (SCENES[leftSceneName].drawFarLand === null) {
    drawFarLandToSea(rightSide, leftColors, false);
  }

  // The haze of a hot scene fades out toward a scene with none.
  drawJoinHaze(leftColors, rightColors, JOIN_WIDTH);
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, JOIN_WIDTH);
  drawJoinTrees(leftSceneName, rightSceneName, leftColors, rightColors, joinName, time);
}
