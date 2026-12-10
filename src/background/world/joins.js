// The strips between two seasons ("joins"). The camera passes one when it moves from a season to the next.
// A join is made by itself from the two seasons around it: each season's mountains, water and ground
// go on into the strip from its own side, and the two fade into each other across it.
// The edge where the ground starts is one line for both sides. It bends from the left season's edge
// to the right season's edge, so no second, faded edge shows. The edge where the water starts does
// the same: a lake narrows into a river, or ends in a shore where the next scene has fields.
// Summer has open sea at the horizon. In a join with summer, the other season's mountains and far shore
// are not faded. They end at a coast: the mountains sink into the sea, and the far shore ends.
// The sun or moon shines on the water of the join too, but not on its land (drawJoinReflection).
// Rain rings land on its water too (drawJoinRainRings). Both fade out toward the frozen winter lake.
// Two trees stand in it: a tree of the left season on the left, and one of the right season on the right.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  ctx,
  drawCached,
  drawLayerStrip,
  drawOnLayer,
  makeLayer,
  setWorldOffsetX,
  toFinePixel,
} from "../drawing/canvas.js";
import { easeInOut, pseudoRandom, withSeededRandom } from "../drawing/math.js";
import { drawCircle, drawColorPicture } from "../drawing/shapes.js";
import { SHORE_OVERHANG, drawStillStrokeTree, getStrokeTreeColors, makeStrokeTree } from "../drawing/trees.js";
import { drawSwayingPine } from "../drawing/pines.js";
import { drawBareTree, makeBareTree } from "../drawing/bare-trees.js";
import { drawGrassTuft } from "../drawing/grass.js";
import { drawReflection } from "../drawing/water.js";
import { ISLAND_RIGHT } from "../seasons/summer/lighthouse-island.js";
import { drawCrateStack } from "../seasons/harbour.js";
import { drawBananaPlant } from "../seasons/rainforest.js";
import { WINDOW_LIGHT_COLOR } from "../seasons/winter/cabin.js";
import { getWinterPineColors } from "../seasons/winter/winter.js";
import { SCENES } from "./scenes.js";
import { drawBoatOnPiece } from "./boat.js";
import { getWeatherLook } from "../weather/weather.js";
import { drawRainRings } from "../weather/rain.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import { drawFarFields } from "../drawing/far-fields.js";
import { CAPE_PIER, JOIN_WIDTH, LAND_REACH_TO_OPEN_SEA, SEASON_ORDER } from "./layout.js";

// Each side of a join is drawn here first, so it can fade out before the two sides are put together.
const joinLeftLayer = makeLayer();
const joinRightLayer = makeLayer();

// On summer's right side, summer's island reaches into the join and ends there (ISLAND_RIGHT in
// lighthouse-island.js). The land of the next season starts where the island ends, so the island runs on into it.
const ISLAND_END_X = ISLAND_RIGHT - WIDTH;
// Next to summer, the far shore gets a sand beach like summer's island. It thins out over this
// length away from the coast, into the season's own shore, in grid steps.
const BEACH_LENGTH = 60;
// How wide the slope is where the mountains rise from the sea, in grid steps.
const MOUNTAIN_RISE_WIDTH = 70;


// 2 tiny cottages on the cape, by the pier, in front of the far forest. One character per fine pixel:
// r is the roof, w the wall, d the door and y a window. The windows light up at night.
const CAPE_COTTAGE = [
  "...rr...",
  "..rrrr..",
  ".rrrrrr.",
  "rrrrrrrr",
  ".wwwwww.",
  ".wydwyw.",
  ".wwdwww.",
];
// In join x: the left edge of each cottage, and its roof color in spring's colors.
const CAPE_COTTAGES = [
  { x: 68, roof: "houseRoof" },
  { x: 76, roof: "houseRoofOther" },
];

// The cottages stand on the far shore. sky gives the night: windows glow as it gets dark.
function drawCapeCottages(colors, sky) {
  const height = CAPE_COTTAGE.length * FINE_PIXEL;
  const topY = HORIZON_Y - 1.5 - height;
  CAPE_COTTAGES.forEach((cottage) => {
    const palette = { r: colors[cottage.roof], w: colors.houseWall, d: colors.houseDoor, y: colors.houseWindow };
    drawColorPicture(CAPE_COTTAGE, palette, cottage.x, topY, FINE_PIXEL);
    // The window light glows, so it uses WINDOW_LIGHT_COLOR from cabin.js, not the tinted colors.
    const glow = sky.colors.starBrightness;
    if (glow > 0) {
      ctx.globalAlpha = glow;
      drawColorPicture(CAPE_COTTAGE, { y: WINDOW_LIGHT_COLOR }, cottage.x, topY, FINE_PIXEL);
      ctx.globalAlpha = 1;
    }
  });
}

// The pier on the cape, seen from the side: a plank deck with a dark edge under it,
// and a post every 3 steps down into the water. colors are spring's.
function drawCapePier(colors) {
  ctx.fillStyle = colors.pierShade;
  for (let x = CAPE_PIER.fromX + 2; x < CAPE_PIER.fromX + CAPE_PIER.length; x += 3) {
    ctx.fillRect(x, HORIZON_Y - 1, FINE_PIXEL, 1.5);
  }
  ctx.fillRect(CAPE_PIER.fromX, HORIZON_Y - 1.5, CAPE_PIER.length, FINE_PIXEL);
  ctx.fillStyle = colors.pier;
  ctx.fillRect(CAPE_PIER.fromX, HORIZON_Y - 2, CAPE_PIER.length, FINE_PIXEL);
}

// Where the trees in a join stand, in grid steps from the join's left edge.
// The big trees at the edge of each season reach about 35 steps into the join, so these two stand
// between them. They are small enough that no tree covers another one.
const JOIN_TREE_SPOTS = [
  { x: 57, baseY: 170, height: 46 },
  { x: 104, baseY: 168, height: 42 },
];

// Stroke trees are planned once, because their leaf strokes are random. The key is the spot and the season.
const joinTrees = new Map();

// Returns the season of the tree at a spot: the season whose ground the spot is closer to.
function getJoinTreeSeason(spot, leftSeason, rightSeason) {
  if (spot.x < JOIN_WIDTH / 2) {
    return leftSeason;
  }
  return rightSeason;
}

// Returns the y where the ground starts at joinX (in grid steps from the join's left edge).
// It goes from the left season's edge to the right season's edge, slowly at both ends,
// so it meets each season's own edge without a bend.
function getJoinGroundTopY(leftSeason, rightSeason, time, joinX) {
  const share = easeInOut(joinX / JOIN_WIDTH);
  const leftY = SCENES[leftSeason].getGroundTopY(WIDTH + joinX, time);
  const rightY = SCENES[rightSeason].getGroundTopY(joinX - JOIN_WIDTH, time);
  return toFinePixel(leftY + (rightY - leftY) * share);
}

// Returns the y where the water starts at joinX, from the left season's to the right season's, like
// the ground edge (see getJoinGroundTopY). It is never below the ground edge.
function getJoinWaterTopY(leftSeason, rightSeason, time, joinX, groundTopY) {
  const share = easeInOut(joinX / JOIN_WIDTH);
  const leftY = SCENES[leftSeason].getWaterTopY(WIDTH + joinX, time);
  const rightY = SCENES[rightSeason].getWaterTopY(joinX - JOIN_WIDTH, time);
  return Math.min(groundTopY, toFinePixel(leftY + (rightY - leftY) * share));
}

// The tree of a season at a spot: a leafy tree, or a bare tree with makeTree = makeBareTree. It is made
// the first time it is drawn, inside withSeededRandom, so it has the same leaves or branches every time,
// and the other random parts of the scene keep their look. The seed is different for each spot and season.
function getJoinStrokeTree(spot, season, makeTree = makeStrokeTree) {
  const key = spot.x + "-" + season;
  if (!joinTrees.has(key)) {
    // A scene that is not in SEASON_ORDER, like the bay, gets the number after the 4 seasons.
    let sceneNumber = SEASON_ORDER.indexOf(season);
    if (sceneNumber === -1) {
      sceneNumber = SEASON_ORDER.length;
    }
    const seed = 5000 + spot.x * 10 + sceneNumber;
    joinTrees.set(key, withSeededRandom(seed, () => makeTree(spot.x, spot.baseY, spot.height)));
  }
  return joinTrees.get(key);
}

// One tree of a scene at a spot: an autumn birch, a snowy pine, a bare tree of the mild winter, a cherry
// tree in bloom or a leafy tree of the bay or the summer lake. The harbour has a stack of crates there,
// the rainforest a banana plant, and the beach beach grass by a rock.
function drawJoinTree(spot, season, colors, joinName, time) {
  const treeName = joinName + "-tree-" + spot.x;
  if (season === "autumn") {
    const leafNames = ["orangeLeaves", "yellowLeaves", "redLeaves"];
    const leafName = leafNames[Math.floor(pseudoRandom(spot.x, 41) * leafNames.length)];
    drawStillStrokeTree(treeName, getJoinStrokeTree(spot, season), getStrokeTreeColors(colors, colors[leafName]));
  } else if (season === "spring") {
    drawStillStrokeTree(treeName, getJoinStrokeTree(spot, season), getStrokeTreeColors(colors, colors.blossomTree));
  } else if (season === "bay" || season === "summerLake") {
    drawStillStrokeTree(treeName, getJoinStrokeTree(spot, season), getStrokeTreeColors(colors, colors.leafyTree));
  } else if (season === "mildWinter") {
    drawBareTree(getJoinStrokeTree(spot, season, makeBareTree), colors);
  } else if (season === "harbour") {
    drawCrateStack(colors, spot.x - 6, Math.min(spot.baseY, HEIGHT - 2));
  } else if (season === "rainforest") {
    drawBananaPlant(colors, spot.x, Math.min(spot.baseY, HEIGHT - 2), spot.height * 0.8);
  } else if (season === "winter") {
    const pine = { x: spot.x, baseY: spot.baseY, height: spot.height };
    // pseudoRandom picks the pine's green, the same in every frame.
    const green = Math.floor(pseudoRandom(spot.x, 43) * colors.pine.length);
    drawSwayingPine(joinName + "-pine-" + spot.x, pine, getWinterPineColors(colors, green), time);
  } else {
    const groundY = Math.min(spot.baseY, HEIGHT - 2);
    ctx.fillStyle = colors.rockShade;
    drawCircle(spot.x + 4, groundY - 2, 3);
    ctx.fillStyle = colors.rock;
    drawCircle(spot.x + 3, groundY - 3, 2);
    drawGrassTuft(spot.x - 2, groundY, 12, [colors.palmLeafShade, colors.palmLeaf, colors.palmLeafLight]);
  }
}

// Makes a side of the join fade across it. fromOpacity is how solid it is at the left edge,
// toOpacity at the right edge. The fade is slow at both edges, so they match the seasons next to them.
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
  layer.ctx.fillRect(0, 0, JOIN_WIDTH, HEIGHT);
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

// Draws one side of a join on its layer: the season's base, from side.baseFromX in the season's own x.
// getGroundTopY and getWaterTopY give the shared ground and water edges at a join x. Above the water
// edge, the side's fields (see far-fields.js). withFarLand adds the mountains and the far shore, so
// they fade with the side. A side that does not move is drawn once and cached.
function drawJoinSide(side, time, getGroundTopY, getWaterTopY, isMoving, withFarLand) {
  const scene = SCENES[side.season];
  const toX = side.baseFromX + JOIN_WIDTH;
  const drawSide = () => drawInSidePlace(side, () => {
    // The base draws in the season's own x. Adding shiftX turns that into the join x.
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
  drawOnLayer(side.layer, () => {
    if (isMoving) {
      drawSide();
    } else {
      drawCached(side.cacheName, side.colors, drawSide);
    }
  });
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

// In a join with summer: the other season's mountains and far shore, solid, up to the coast.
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
  const cacheColors = [landSide.colors, seaColors.islandSand];
  drawCached(landSide.cacheName + "-far-land", cacheColors, () => {
    drawInSidePlace(landSide, () => {
      // The far land draws in the season's own x. Subtracting shiftX turns a join x into it.
      const getSideHeightShare = (x) => getHeightShare(x + landSide.shiftX);
      const fromX = landFromX - landSide.shiftX;
      const toX = landToX - landSide.shiftX;
      SCENES[landSide.season].drawFarLand(landSide.colors, fromX, toX, getSideHeightShare);
    });
    drawBeachNearSea(seaColors.islandSand, coastX, isLandOnLeft);
  });
}

// The reflection of the sun or moon on the water of the join, only above the shared ground edge.
// It is as strong as the sides that have one: it fades out toward the frozen winter lake.
function drawJoinReflection(leftSeason, rightSeason, sky, time, getGroundTopY, getWaterTopY) {
  const rightShare = easeInOut(Math.min(1, Math.max(0, sky.lightPosition.x / JOIN_WIDTH)));
  let strength = 0;
  if (SCENES[leftSeason].hasReflection) {
    strength += 1 - rightShare;
  }
  if (SCENES[rightSeason].hasReflection) {
    strength += rightShare;
  }
  if (strength === 0) {
    return;
  }

  ctx.save();
  clipToJoinWater(getGroundTopY, getWaterTopY);
  ctx.globalAlpha = strength;
  drawReflection(sky, HORIZON_Y, HEIGHT, time, 0, JOIN_WIDTH);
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
function drawJoinRainRings(leftSeason, rightSeason, sky, time, getGroundTopY, getWaterTopY) {
  if (getWeatherLook().rain === 0) {
    return;
  }
  let leftOpacity = 0;
  if (SCENES[leftSeason].hasReflection) {
    leftOpacity = 1;
  }
  let rightOpacity = 0;
  if (SCENES[rightSeason].hasReflection) {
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
  drawLayerStrip(joinRainLayer, 0, JOIN_WIDTH);
  ctx.restore();
}

// Draws the join between two seasons on the current canvas, with its left edge at x = 0.
// leftWorldX and rightWorldX are where the two seasons stand in the world, for their mountains.
// sky holds the sky colors and where the sun or moon is, in join x.
export function drawJoin(leftSeason, rightSeason, leftColors, rightColors, time, leftWorldX, rightWorldX, sky) {
  const joinName = leftSeason + "-" + rightSeason;
  // The left season goes on past its right edge, so its x runs from WIDTH to WIDTH + JOIN_WIDTH here.
  const leftSide = {
    layer: joinLeftLayer, cacheName: joinName + "-left", season: leftSeason, colors: leftColors,
    worldX: leftWorldX, baseFromX: WIDTH, shiftX: -WIDTH,
  };
  // The right season goes on before its left edge, so its x runs from -JOIN_WIDTH to 0 here.
  const rightSide = {
    layer: joinRightLayer, cacheName: joinName + "-right", season: rightSeason, colors: rightColors,
    worldX: rightWorldX, baseFromX: -JOIN_WIDTH, shiftX: JOIN_WIDTH,
  };

  const getGroundTopY = (joinX) => getJoinGroundTopY(leftSeason, rightSeason, time, joinX);
  const getWaterTopY = (joinX) => getJoinWaterTopY(leftSeason, rightSeason, time, joinX, getGroundTopY(joinX));
  // The shared edge moves when one side moves, like the tide on the beach. Then both sides move.
  const isMoving = SCENES[leftSeason].isBaseMoving || SCENES[rightSeason].isBaseMoving;
  // When both seasons have far land, their mountains stand in the same places, so they can fade.
  const isNextToSea = SCENES[leftSeason].drawFarLand === null || SCENES[rightSeason].drawFarLand === null;
  drawJoinSide(leftSide, time, getGroundTopY, getWaterTopY, isMoving, !isNextToSea);
  drawJoinSide(rightSide, time, getGroundTopY, getWaterTopY, isMoving, !isNextToSea);

  // "lighter" adds the two faded sides together, so in the middle each one shows by half.
  // Where only one side has something, like mountains, it fades out with its side.
  fadeJoinSide(joinLeftLayer, 1, 0);
  fadeJoinSide(joinRightLayer, 0, 1);
  drawLayerStrip(joinLeftLayer, 0, JOIN_WIDTH);
  ctx.globalCompositeOperation = "lighter";
  drawLayerStrip(joinRightLayer, 0, JOIN_WIDTH);
  ctx.globalCompositeOperation = "source-over";

  drawJoinReflection(leftSeason, rightSeason, sky, time, getGroundTopY, getWaterTopY);
  drawJoinRainRings(leftSeason, rightSeason, sky, time, getGroundTopY, getWaterTopY);
  // The join starts where the left season ends in the world.
  drawBoatOnPiece(leftWorldX + WIDTH, time, sky);

  if (SCENES[rightSeason].drawFarLand === null) {
    drawFarLandToSea(leftSide, rightColors, true);
    if (leftSeason === "spring") {
      drawCapeCottages(leftColors, sky);
      drawCapePier(leftColors);
    }
  } else if (SCENES[leftSeason].drawFarLand === null) {
    drawFarLandToSea(rightSide, leftColors, false);
  }

  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, JOIN_WIDTH);
  JOIN_TREE_SPOTS.forEach((spot) => {
    const season = getJoinTreeSeason(spot, leftSeason, rightSeason);
    let treeColors = leftColors;
    if (season === rightSeason) {
      treeColors = rightColors;
    }
    drawJoinTree(spot, season, treeColors, joinName, time);
  });
}
