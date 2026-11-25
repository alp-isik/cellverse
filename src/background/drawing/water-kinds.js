// The water in front of the far shore, by the kind of water the shown place has (see getWaterKind in
// world/land.js). The lake scenes (spring, the summer lake, autumn, the winter lake and the park) use
// it, so each one fits the land of the place:
// - lake: water from the horizon to the shore at y 140, as before.
// - sea: the same, in the colors of the sea, with white caps, and rocks and seaweed along the shore.
// - river: fields from the horizon down to the far bank, then the river, which flows to the right.
// - none: fields from the horizon down to the ground in front.
// While the land is not known, the scenes show the lake.

import { FINE_PIXEL, HEIGHT, HORIZON_Y, WIDTH, ctx, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawLake } from "./landscape.js";
import { drawBands, drawCircle } from "./shapes.js";
import { getStepsPerMeter, metersToSteps } from "./sizes.js";
import { drawBush } from "./trees.js";
import { drawReflection } from "../sky/sky.js";
import { drawRainRings } from "../weather/rain.js";

// The rocks and the seaweed of a sea shore, the same in every season. A season with snow puts snow on
// the rocks with seaRockSnow.
export const SEA_SHORE_COLORS = {
  seaRock: "#7c7a76",
  seaRockLight: "#a8a59e",
  seaRockShade: "#4e4c4a",
  seaweed: "#4c5226",
  seaFoam: "#eef4f6",
};

// The farms and the road in the fields (see drawFarm), the same in every season: white, yellow or red
// houses with white trims, a red barn, dark roofs and a gravel road. A season with snow puts snow on the roofs with farmRoofSnow, and
// can give the road its own color.
export const FARM_COLORS = {
  farmHouseWall: "#ece6d8",
  farmYellowWall: "#e2c070",
  farmBarnWall: "#a8402e",
  farmWallShade: "#4a3430",
  farmTrim: "#f4f0e6",
  farmDoor: "#5a3a2a",
  farmChimney: "#8a5a48",
  farmRoof: "#4a3a34",
  farmRoofLight: "#6e5a50",
  farmWindow: "#2e3640",
  farRoad: "#c4b08a",
};

// The kind of water of the shown place: "sea", "lake", "river", "none", or null while it is not known.
// main.js sets it in each frame.
let placeWaterKind = null;

export function setPlaceWaterKind(kind) {
  placeWaterKind = kind;
}

// The kind the scenes draw: the kind of the place, or the lake while it is not known.
export function getShownWaterKind() {
  if (placeWaterKind === null) {
    return "lake";
  }
  return placeWaterKind;
}

// True when the shown scene has water in front of the far shore, so ducks and fish fit there.
export function hasWaterInFront() {
  if (getShownWaterKind() === "none") {
    return false;
  }
  return true;
}

// True when open water reaches the far shore at the horizon: by a lake or the sea. Then a boat or a
// ferry can sail along the far shore. A river has fields behind it, and no water has none.
export function hasWaterToTheHorizon() {
  const kind = getShownWaterKind();
  if (kind === "lake" || kind === "sea") {
    return true;
  }
  return false;
}

// The color of the slim line under the far forest (see drawShoreLine in trees.js). By a lake or the
// sea it is the shore: lakeShoreColor. Over fields there is no shore, so it takes the color of the far
// fields in the haze, and the forest stands on the fields.
export function getFarShoreColor(colors, lakeShoreColor) {
  if (hasWaterToTheHorizon() || colors.farFields === undefined) {
    return lakeShoreColor;
  }
  return mixColors(colors.farFields[1], colors.farFieldHaze, FIELD_HAZE);
}

// The far bank of the river, in grid steps. The river is about 14 steps wide, from here down to the
// shore at y 140.
const RIVER_TOP_Y = 126;

function getRiverTopY(x) {
  return RIVER_TOP_Y + toFinePixel(Math.sin(x * 0.025 + 2) * 1.5);
}

// The y where the water starts at x in a scene: the horizon by a lake or the sea, the far bank by a
// river. With no water, the fields go down to the ground in front, so it is groundTopY.
export function getWaterTopY(x, groundTopY) {
  const kind = getShownWaterKind();
  if (kind === "river") {
    return getRiverTopY(x);
  }
  if (kind === "none") {
    return groundTopY;
  }
  return HORIZON_Y;
}

// The top of the water's color bands: the horizon, or just above the river's far bank, which goes up
// and down a bit.
export function getWaterBandTopY() {
  if (getShownWaterKind() === "river") {
    return RIVER_TOP_Y - 2;
  }
  return HORIZON_Y;
}

// The highest y where a fish jumps, in water that is still far enough from the bank.
export function getFishTopY() {
  if (getShownWaterKind() === "river") {
    return RIVER_TOP_Y + 3;
  }
  return HORIZON_Y + 10;
}

// The water colors of the scene: the sea has its own, the lake and the river use the lake colors.
export function getPlaceWaterColors(colors) {
  if (getShownWaterKind() === "sea") {
    return colors.sea;
  }
  return colors.lake;
}

// The water in every frame. shines are the lake's drifting light lines (see drawLake). bottomY is
// where the ground in front covers the water. With no water, it draws nothing: the fields are in the
// cached land.
export function drawPlaceWater(colors, shines, time, sky, bottomY) {
  const kind = getShownWaterKind();
  if (kind === "lake") {
    drawLake(colors.lake, colors.lakeShine, shines, time, sky, bottomY);
  } else if (kind === "sea") {
    drawSea(colors, shines, time, sky, bottomY);
  } else if (kind === "river") {
    drawRiver(colors, time, sky, bottomY);
  }
}

// How many white caps the sea has at a time, and how long one lasts, in seconds.
const WHITE_CAP_COUNT = 14;
const WHITE_CAP_SECONDS = 5;

// The sea: like the lake in its own colors, with small white caps that come and go. A cap nearer to
// us is longer.
export function drawSea(colors, shines, time, sky, bottomY) {
  drawLake(colors.sea, colors.seaShine, shines, time, sky, bottomY);
  ctx.fillStyle = colors.seaFoam;
  for (let cap = 0; cap < WHITE_CAP_COUNT; cap++) {
    // Each cap shows for a third of its time, then comes back at a new place.
    const age = time / WHITE_CAP_SECONDS + pseudoRandom(cap, 61);
    if (age % 1 > 0.33) {
      continue;
    }
    const round = Math.floor(age);
    const x = toFinePixel(pseudoRandom(cap + round * 31, 62) * WIDTH);
    const y = toFinePixel(HORIZON_Y + 4 + pseudoRandom(cap + round * 31, 63) * (bottomY - HORIZON_Y - 12));
    const length = FINE_PIXEL + toFinePixel((y - HORIZON_Y) / 12);
    ctx.fillRect(x, y, length, FINE_PIXEL);
  }
}

// How many light lines float on the river, and how fast it flows to the right, in grid steps a second.
const RIVER_SHINE_COUNT = 16;
const RIVER_FLOW_SPEED = 3;

// The river, from the far bank down: the lake colors in bands, light lines that float to the right
// with the current, the sun or moon on the water and the rain rings. The fields of the cached land
// cover the water above the far bank.
function drawRiver(colors, time, sky, bottomY) {
  drawBands(colors.lake, getWaterBandTopY(), bottomY);
  ctx.fillStyle = colors.lakeShine;
  for (let shine = 0; shine < RIVER_SHINE_COUNT; shine++) {
    const y = toFinePixel(RIVER_TOP_Y + 2 + pseudoRandom(shine, 64) * (bottomY - RIVER_TOP_Y - 8));
    const startX = pseudoRandom(shine, 65) * (WIDTH + 20);
    const x = toFinePixel(((startX + time * RIVER_FLOW_SPEED) % (WIDTH + 20)) - 10);
    // Nearer lines are a bit longer.
    ctx.fillRect(x, y, 1 + toFinePixel((y - RIVER_TOP_Y) / 6), FINE_PIXEL);
  }
  drawReflection(sky, RIVER_TOP_Y, bottomY, time);
  drawRainRings(RIVER_TOP_Y, bottomY, time, sky);
}

// The fields follow the scale of sizes.js. The ground at NEAR_GROUND_Y is about NEAR_GROUND_METERS
// away, and a thing twice as far away stands half as far below the horizon. So the ground from y 111
// down to the shore is only about 150 m deep: one big field. Further away, the rows of fields get
// thinner and thinner toward the horizon.
const NEAR_GROUND_Y = 140;
const NEAR_GROUND_METERS = 60;
// A hedge between two rows of fields every this many meters away from us, and the width of a field.
const FIELD_DEPTH_METERS = 150;
const FIELD_WIDTH_METERS = 200;
// The trees in the hedges are about this tall, and one stands about every this many meters.
const HEDGE_TREE_METERS = 7;
const HEDGE_TREE_SPACING_METERS = 40;
// The haze grows with the distance: full at HAZE_METERS, where the far rows are mixed this much.
const FIELD_HAZE = 0.5;
const HAZE_METERS = 2500;

// The y of the ground at a distance in meters.
function getGroundYAt(meters) {
  return HORIZON_Y + ((NEAR_GROUND_Y - HORIZON_Y) * NEAR_GROUND_METERS) / meters;
}

// The distance in meters of the ground at y.
function getMetersAt(groundY) {
  return ((NEAR_GROUND_Y - HORIZON_Y) * NEAR_GROUND_METERS) / (groundY - HORIZON_Y);
}

// The rows of fields, far first: { topY, bottomY } on the fine grid. The hedges stand at the tops.
// Rows that would be thinner than a fine pixel melt into the haze line at the horizon. The nearest row
// goes on down to the bottom edge, and the clip ends it.
function makeFieldRows() {
  const tops = [];
  for (let row = 1; ; row++) {
    const topY = toFinePixel(getGroundYAt(NEAR_GROUND_METERS + row * FIELD_DEPTH_METERS));
    if (topY <= HORIZON_Y + FINE_PIXEL || tops.includes(topY)) {
      break;
    }
    tops.unshift(topY);
  }
  tops.unshift(HORIZON_Y);
  return tops.map((topY, i) => {
    let bottomY = HEIGHT;
    if (i + 1 < tops.length) {
      bottomY = tops[i + 1];
    }
    return { topY, bottomY };
  });
}

const FIELD_ROWS = makeFieldRows();

// The fields from the horizon down to getBottomY(x), from fromX to toX: rows of fields in the
// colors of the season (colors.farFields), and hedges between them (colors.hedge) with trees in them,
// lit from the left (colors.hedgeLight). The nearest row is one big field with furrows
// (colors.farFieldStripes). Where water lies between the fields and the ground in front
// (getGroundTopY), a slim dark bank edges the fields. The fields stand on the world x, so they go on
// across a join without a break. A scene without field colors draws none.
export function drawFarFields(colors, fromX, toX, getBottomY, getGroundTopY) {
  if (colors.farFields === undefined) {
    return;
  }
  ctx.save();
  clipToFields(fromX, toX, getBottomY);
  FIELD_ROWS.forEach((row, rowNumber) => {
    const isNearField = rowNumber === FIELD_ROWS.length - 1;
    if (isNearField) {
      drawNearField(colors, row, fromX, toX);
    } else {
      drawFieldRow(colors, rowNumber, row, fromX, toX);
    }
    drawHedge(colors, rowNumber, row.topY, fromX, toX);
    if (isNearField) {
      drawRoad(colors, row.topY, fromX, toX);
    }
    drawFarms(colors, rowNumber, row.topY, fromX, toX);
    if (isNearField) {
      drawStrawBales(colors, fromX, toX);
    }
  });
  ctx.restore();
  drawBank(colors.hedge, fromX, toX, getBottomY, getGroundTopY);
}

// The bank at the foot of the fields, where water lies in front of them.
function drawBank(bankColor, fromX, toX, getBottomY, getGroundTopY) {
  ctx.fillStyle = bankColor;
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const bottomY = getBottomY(x);
    if (bottomY > HORIZON_Y + 1 && getGroundTopY(x) - bottomY > 1) {
      ctx.fillRect(x, bottomY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// A clip keeps the drawing inside the fields: from the horizon down to getBottomY.
function clipToFields(fromX, toX, getBottomY) {
  ctx.beginPath();
  ctx.moveTo(fromX, HORIZON_Y);
  ctx.lineTo(toX, HORIZON_Y);
  for (let x = toX; x >= fromX; x -= FINE_PIXEL) {
    ctx.lineTo(x, getBottomY(x));
  }
  ctx.closePath();
  ctx.clip();
}

// How much a row at topY is mixed toward the haze at the horizon.
function getHaze(topY) {
  if (topY <= HORIZON_Y) {
    return FIELD_HAZE;
  }
  return FIELD_HAZE * Math.min(1, getMetersAt(topY) / HAZE_METERS);
}

// Which field of a row stands at a world x. A slow wave makes the fields of a row a bit wider or
// narrower, so they do not look like a grid.
function getFieldAt(rowNumber, fieldWidth, worldX) {
  const wave = 0.25 * Math.sin(worldX * 0.04 + rowNumber * 1.7);
  return Math.floor((worldX + rowNumber * 37) / fieldWidth + wave);
}

// One row of far fields. Each field is one run of fine columns with the same field. The haze line at
// the horizon has no fields of its own size, so it uses the size of the row below it.
function drawFieldRow(colors, rowNumber, row, fromX, toX) {
  const fieldWidth = Math.max(4, FIELD_WIDTH_METERS * getStepsPerMeter(row.bottomY));
  const haze = getHaze(row.topY);
  const startX = toFinePixel(fromX) - FINE_PIXEL;
  let runStartX = startX;
  let runField = getFieldAt(rowNumber, fieldWidth, runStartX + worldOffsetX);
  for (let x = startX + FINE_PIXEL; x <= toX + FINE_PIXEL; x += FINE_PIXEL) {
    const field = getFieldAt(rowNumber, fieldWidth, x + worldOffsetX);
    if (field !== runField || x > toX) {
      drawField(colors, rowNumber, runField, runStartX, x, row, haze);
      runStartX = x;
      runField = field;
    }
  }
}

// One far field: its color, and a hedge along its left edge when the row is deep enough to show it.
// Far rows are too thin for furrows.
function drawField(colors, rowNumber, field, fromX, toX, row, haze) {
  const look = Math.floor(pseudoRandom(field, 66 + rowNumber) * colors.farFields.length);
  ctx.fillStyle = mixColors(colors.farFields[look], colors.farFieldHaze, haze);
  ctx.fillRect(fromX, row.topY, toX - fromX, row.bottomY - row.topY);
  if (row.bottomY - row.topY >= 1.5 && pseudoRandom(field, 80 + rowNumber) < 0.7) {
    ctx.fillStyle = mixColors(colors.hedge, colors.farFieldHaze, haze);
    ctx.fillRect(fromX, row.topY, FINE_PIXEL, row.bottomY - row.topY);
  }
}

// How far apart the furrows of the near field are, in meters.
const FURROW_METERS = 12;

// The near field: one big field in the first look of the season (colors.farFields[0]), with furrows
// across it that get closer together further away.
function drawNearField(colors, row, fromX, toX) {
  ctx.fillStyle = colors.farFields[0];
  ctx.fillRect(fromX, row.topY, toX - fromX, row.bottomY - row.topY);
  ctx.fillStyle = colors.farFieldStripes[0];
  const farMeters = getMetersAt(row.topY);
  for (let meters = NEAR_GROUND_METERS; meters < farMeters; meters += FURROW_METERS) {
    ctx.fillRect(fromX, toFinePixel(getGroundYAt(meters)), toX - fromX, FINE_PIXEL);
  }
}

// The hedge on the far edge of a row: a slim dark line, with round trees in it now and then, as big as
// the scale makes them at that distance (see sizes.js). The first row is the haze line at the horizon.
function drawHedge(colors, rowNumber, topY, fromX, toX) {
  if (rowNumber === 0) {
    return;
  }
  const haze = getHaze(topY);
  const hedgeColors = [colors.hedge, mixColors(colors.hedge, colors.hedgeLight, 0.5), colors.hedgeLight];
  const bushColors = hedgeColors.map((color) => mixColors(color, colors.farFieldHaze, haze));
  ctx.fillStyle = bushColors[0];
  ctx.fillRect(fromX, topY, toX - fromX, FINE_PIXEL);

  const treeHeight = metersToSteps(HEDGE_TREE_METERS, topY);
  if (treeHeight < 1.5) {
    return;
  }
  // The chance of a tree at each grid step, so that one stands about every HEDGE_TREE_SPACING_METERS.
  const treeChance = 1 / (HEDGE_TREE_SPACING_METERS * getStepsPerMeter(topY));
  const radius = treeHeight / 2;
  for (let x = Math.floor(fromX - radius); x < toX + radius; x += 1) {
    if (pseudoRandom(x + worldOffsetX, 90 + rowNumber) < treeChance) {
      drawBush(x, topY + FINE_PIXEL, radius, bushColors);
    }
  }
}

// The gravel road along the far edge of the near field, just in front of the hedge. It is about 5 m
// wide, but seen so flat from here that it is a slim line.
const ROAD_METERS = 5;

function drawRoad(colors, hedgeY, fromX, toX) {
  const farMeters = getMetersAt(hedgeY + FINE_PIXEL);
  const nearY = toFinePixel(getGroundYAt(farMeters - ROAD_METERS));
  ctx.fillStyle = colors.farRoad;
  ctx.fillRect(fromX, hedgeY + FINE_PIXEL, toX - fromX, Math.max(FINE_PIXEL, nearY - hedgeY));
}

// A farm stands about every FARM_SPACING_METERS along a hedge: a house, a barn to its right in most
// farms, and a yard tree to the left. Sizes in meters. Farms smaller than FARM_SMALLEST_STEPS wide are
// too far away to show.
const FARM_SPACING_METERS = 350;
// width is the long side we look at, depth the gable end, which we see from the left at an angle.
const FARM_HOUSE = { width: 10, depth: 7, wallHeight: 5, roofHeight: 3.5 };
const FARM_BARN = { width: 15, depth: 10, wallHeight: 5.5, roofHeight: 4.5 };
// The gable end turns away from us, so it looks this much narrower than it is.
const GABLE_SHARE = 0.5;
const FARM_TREE_METERS = 9;
const FARM_SMALLEST_STEPS = 3;
// A building this many steps wide or more gets its windows, doors and trims.
const FARM_DETAIL_STEPS = 6;
// The windows of the farms glow at night in this warm light. It is not in the color set, so it stays
// bright (like WINDOW_LIGHT_COLOR of the cabin).
const FARM_WINDOW_LIGHT = "#ffd27a";

// The farms along the hedge at hedgeY. They stand on the world x, so they stay in place across a join.
function drawFarms(colors, rowNumber, hedgeY, fromX, toX) {
  if (rowNumber === 0) {
    return;
  }
  const stepsPerMeter = getStepsPerMeter(hedgeY);
  if (FARM_HOUSE.width * stepsPerMeter < FARM_SMALLEST_STEPS) {
    return;
  }
  const farmChance = 1 / (FARM_SPACING_METERS * stepsPerMeter);
  const farmWidth = (FARM_HOUSE.width + FARM_BARN.width + (FARM_HOUSE.depth + FARM_BARN.depth) * GABLE_SHARE + 3) * stepsPerMeter;
  const farmColors = getHazyFarmColors(colors, getHaze(hedgeY));
  for (let x = Math.floor(fromX - farmWidth); x < toX + farmWidth; x += 1) {
    const worldX = x + worldOffsetX;
    if (pseudoRandom(worldX, 110 + rowNumber) < farmChance) {
      drawFarm(farmColors, worldX, x, hedgeY + FINE_PIXEL, stepsPerMeter);
    }
  }
}

// One farm at leftX: the yard tree, the house and the barn. The house is white, yellow or red, picked
// by the farm's world x, the same every time. The barn is red.
function drawFarm(colors, worldX, leftX, groundY, stepsPerMeter) {
  const treeRadius = toFinePixel((FARM_TREE_METERS / 2) * stepsPerMeter);
  if (treeRadius >= 1) {
    drawBush(leftX - FINE_PIXEL, groundY, treeRadius, colors.farmTree);
  }
  const houseWalls = [colors.farmHouseWall, colors.farmHouseWall, colors.farmYellowWall, colors.farmBarnWall];
  const houseWall = houseWalls[Math.floor(pseudoRandom(worldX, 112) * houseWalls.length)];
  drawFarmHouse(leftX, groundY, stepsPerMeter, colors, houseWall);
  if (pseudoRandom(worldX, 111) < 0.7) {
    const houseSize = getBuildingSteps(FARM_HOUSE, stepsPerMeter);
    const barnX = leftX + houseSize.gableWidth + houseSize.width + toFinePixel(3 * stepsPerMeter);
    drawFarmBarn(barnX, groundY, stepsPerMeter, colors);
  }
}

// The farm colors mixed toward the haze, like the fields around them. The yard tree uses the hedge
// colors.
function getHazyFarmColors(colors, haze) {
  const hazy = {};
  for (const name of Object.keys(FARM_COLORS)) {
    hazy[name] = mixColors(colors[name], colors.farFieldHaze, haze);
  }
  if (colors.farmRoofSnow !== undefined) {
    hazy.farmRoofSnow = mixColors(colors.farmRoofSnow, colors.farFieldHaze, haze);
  }
  const treeColors = [colors.hedge, mixColors(colors.hedge, colors.hedgeLight, 0.5), colors.hedgeLight];
  hazy.farmTree = treeColors.map((color) => mixColors(color, colors.farFieldHaze, haze));
  // The night share comes with the colors of the scene (see camera.js). The windows glow by it.
  hazy.nightShare = colors.nightShare || 0;
  return hazy;
}

// The size of a building in grid steps, on the fine grid: { gableWidth, width, wallHeight, roofHeight }.
function getBuildingSteps(building, stepsPerMeter) {
  return {
    gableWidth: Math.max(1, toFinePixel(building.depth * GABLE_SHARE * stepsPerMeter)),
    width: Math.max(1.5, toFinePixel(building.width * stepsPerMeter)),
    wallHeight: Math.max(1, toFinePixel(building.wallHeight * stepsPerMeter)),
    roofHeight: Math.max(FINE_PIXEL, toFinePixel(building.roofHeight * stepsPerMeter)),
  };
}

// The farm house: the body with its gable, a chimney on the roof, and when it is big enough, a door
// with a step and white-framed windows on the long side, and windows in the gable. The windows glow at
// night.
function drawFarmHouse(leftX, groundY, stepsPerMeter, colors, wallColor) {
  const size = getBuildingSteps(FARM_HOUSE, stepsPerMeter);
  const wallTopY = groundY - size.wallHeight;
  const frontX = leftX + size.gableWidth;
  drawFarmBody(leftX, wallTopY, size, colors, wallColor);
  // The chimney stands on the roof, from halfway up to a bit above the ridge.
  const chimneyX = frontX + toFinePixel(size.width * 0.3);
  const chimneyTopY = wallTopY - size.roofHeight - Math.max(FINE_PIXEL, toFinePixel(size.roofHeight * 0.3));
  const chimneyBottomY = wallTopY - toFinePixel(size.roofHeight / 2);
  ctx.fillStyle = colors.farmChimney;
  ctx.fillRect(chimneyX, chimneyTopY, Math.max(FINE_PIXEL, toFinePixel(size.width / 12)), chimneyBottomY - chimneyTopY);

  if (size.width < FARM_DETAIL_STEPS) {
    drawFarmWindowDot(frontX + toFinePixel(size.width / 2), wallTopY + FINE_PIXEL, colors);
    return;
  }
  // The door in the middle of the long side, with a step in front of it.
  const doorX = frontX + toFinePixel(size.width / 2) - FINE_PIXEL;
  const doorHeight = toFinePixel(size.wallHeight * 0.6);
  ctx.fillStyle = colors.farmDoor;
  ctx.fillRect(doorX, groundY - doorHeight, 2 * FINE_PIXEL, doorHeight);
  ctx.fillStyle = colors.farmTrim;
  ctx.fillRect(doorX - FINE_PIXEL, groundY - FINE_PIXEL, 4 * FINE_PIXEL, FINE_PIXEL);
  // 2 windows on each side of the door, and one in the gable, with one more up in its point.
  const windowY = wallTopY + toFinePixel(size.wallHeight * 0.25);
  [0.12, 0.3, 0.6, 0.78].forEach((share) => {
    drawFarmWindow(frontX + toFinePixel(size.width * share), windowY, colors);
  });
  const gableWindowX = leftX + toFinePixel(size.gableWidth / 2) - FINE_PIXEL;
  drawFarmWindow(gableWindowX, windowY, colors);
  if (size.roofHeight >= 3) {
    drawFarmWindow(gableWindowX, wallTopY - toFinePixel(size.roofHeight * 0.6), colors);
  }
}

// The barn: the body with its gable, white trims at the corners, and when it is big enough, a big
// double door with a white frame and a white cross on each half, a small window high on each side,
// and a hay door in the gable.
function drawFarmBarn(leftX, groundY, stepsPerMeter, colors) {
  const size = getBuildingSteps(FARM_BARN, stepsPerMeter);
  const wallTopY = groundY - size.wallHeight;
  const frontX = leftX + size.gableWidth;
  drawFarmBody(leftX, wallTopY, size, colors, colors.farmBarnWall);
  if (size.width < FARM_DETAIL_STEPS) {
    return;
  }
  // The white trims at the corners.
  ctx.fillStyle = colors.farmTrim;
  ctx.fillRect(leftX, wallTopY, FINE_PIXEL, size.wallHeight);
  ctx.fillRect(frontX, wallTopY, FINE_PIXEL, size.wallHeight);
  ctx.fillRect(frontX + size.width - FINE_PIXEL, wallTopY, FINE_PIXEL, size.wallHeight);

  // The double door in the middle of the long side, with a white frame and a white cross on each half.
  const doorWidth = toFinePixel(size.width * 0.3);
  const doorHeight = toFinePixel(size.wallHeight * 0.75);
  const doorX = frontX + toFinePixel((size.width - doorWidth) / 2);
  const doorTopY = groundY - doorHeight;
  ctx.fillStyle = colors.farmTrim;
  ctx.fillRect(doorX - FINE_PIXEL, doorTopY - FINE_PIXEL, doorWidth + 2 * FINE_PIXEL, doorHeight + FINE_PIXEL);
  ctx.fillStyle = colors.farmDoor;
  ctx.fillRect(doorX, doorTopY, doorWidth, doorHeight);
  ctx.fillStyle = colors.farmTrim;
  ctx.fillRect(doorX + toFinePixel(doorWidth / 2), doorTopY, FINE_PIXEL, doorHeight);
  drawDoorCross(doorX, doorTopY, toFinePixel(doorWidth / 2), doorHeight);
  drawDoorCross(doorX + toFinePixel(doorWidth / 2) + FINE_PIXEL, doorTopY, toFinePixel(doorWidth / 2) - FINE_PIXEL, doorHeight);

  // A small window high on each side of the door.
  const windowY = wallTopY + FINE_PIXEL;
  drawFarmWindow(frontX + toFinePixel(size.width * 0.15), windowY, colors);
  drawFarmWindow(frontX + toFinePixel(size.width * 0.8), windowY, colors);

  // The hay door high in the gable: dark, in a white frame.
  if (size.roofHeight >= 2) {
    const hayDoorX = leftX + toFinePixel(size.gableWidth / 2) - FINE_PIXEL;
    const hayDoorY = wallTopY - toFinePixel(size.roofHeight * 0.45);
    ctx.fillStyle = colors.farmTrim;
    ctx.fillRect(hayDoorX - FINE_PIXEL, hayDoorY - FINE_PIXEL, 4 * FINE_PIXEL, 4 * FINE_PIXEL);
    ctx.fillStyle = colors.farmDoor;
    ctx.fillRect(hayDoorX, hayDoorY, 2 * FINE_PIXEL, 3 * FINE_PIXEL);
  }
}

// A white cross over a door half: a fine pixel on each diagonal, row by row. ctx.fillStyle is the trim.
function drawDoorCross(leftX, topY, width, height) {
  const rowCount = Math.round(height / FINE_PIXEL);
  for (let row = 0; row < rowCount; row++) {
    const y = topY + row * FINE_PIXEL;
    const offset = toFinePixel(((width - FINE_PIXEL) * row) / Math.max(1, rowCount - 1));
    ctx.fillRect(leftX + offset, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(leftX + width - FINE_PIXEL - offset, y, FINE_PIXEL, FINE_PIXEL);
  }
}

// The body of a farm building, seen at an angle from the left. On the left, the gable end: a wall with
// a point on top, in full light, because the light comes from the left. On the right, the long side,
// a bit darker, with a shaded right end and the shadow of the eaves. Above the long side, the roof
// slopes back up to the ridge, which runs from the point of the gable to the right end. The roof's
// edge along the gable is dark, so the roof stands out from the lit gable. Its lowest row is the dark
// edge of the eaves, and the ridge catches the light. In a snowy winter, snow covers it (farmRoofSnow).
function drawFarmBody(leftX, wallTopY, size, colors, wallColor) {
  const frontX = leftX + size.gableWidth;
  const rightX = frontX + size.width;

  // The long side.
  ctx.fillStyle = wallColor;
  ctx.fillRect(frontX, wallTopY, size.width, size.wallHeight);
  ctx.fillStyle = mixColors(wallColor, colors.farmWallShade, 0.5);
  ctx.fillRect(rightX - FINE_PIXEL, wallTopY, FINE_PIXEL, size.wallHeight);
  ctx.fillRect(frontX, wallTopY, size.width, FINE_PIXEL);

  // The gable end, with its point.
  const gableColor = mixColors(wallColor, colors.farmTrim, 0.3);
  ctx.fillStyle = gableColor;
  ctx.fillRect(leftX, wallTopY, size.gableWidth, size.wallHeight);
  const rowCount = Math.max(1, Math.round(size.roofHeight / FINE_PIXEL));
  for (let roofRow = 0; roofRow < rowCount; roofRow++) {
    const y = wallTopY - (roofRow + 1) * FINE_PIXEL;
    const inset = getGableInset(size, roofRow, rowCount);
    if (size.gableWidth - 2 * inset > 0) {
      ctx.fillStyle = gableColor;
      ctx.fillRect(leftX + inset, y, size.gableWidth - 2 * inset, FINE_PIXEL);
    }
  }

  // The roof, one fine row at a time, from the eaves up to the ridge. Its left end follows the right
  // slope of the gable, and it reaches a fine pixel past the right end.
  for (let roofRow = 0; roofRow < rowCount; roofRow++) {
    const y = wallTopY - (roofRow + 1) * FINE_PIXEL;
    const roofLeftX = frontX - getGableInset(size, roofRow, rowCount);
    ctx.fillStyle = colors.farmRoof;
    if (roofRow === 0) {
      ctx.fillStyle = colors.farmWallShade;
    } else if (colors.farmRoofSnow !== undefined) {
      ctx.fillStyle = colors.farmRoofSnow;
    } else if (roofRow === rowCount - 1) {
      ctx.fillStyle = colors.farmRoofLight;
    }
    ctx.fillRect(roofLeftX, y, rightX + FINE_PIXEL - roofLeftX, FINE_PIXEL);
    // The dark edge of the roof along the gable.
    ctx.fillStyle = colors.farmWallShade;
    ctx.fillRect(roofLeftX, y, FINE_PIXEL, FINE_PIXEL);
  }
}

// How far in from each side of the gable its point is at a roof row: 0 at the eaves, half the gable
// at the ridge.
function getGableInset(size, roofRow, rowCount) {
  return toFinePixel((size.gableWidth / 2) * ((roofRow + 1) / rowCount));
}

// A window with a white frame: 3 x 3 fine pixels, with the dark pane in the middle. The pane glows at
// night.
function drawFarmWindow(leftX, topY, colors) {
  ctx.fillStyle = colors.farmTrim;
  ctx.fillRect(leftX, topY, 3 * FINE_PIXEL, 3 * FINE_PIXEL);
  drawFarmWindowDot(leftX + FINE_PIXEL, topY + FINE_PIXEL, colors);
}

// The pane of a window: one fine pixel, dark by day, warm light at night.
function drawFarmWindowDot(x, y, colors) {
  ctx.fillStyle = mixColors(colors.farmWindow, FARM_WINDOW_LIGHT, colors.nightShare);
  ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
}

// Round straw bales lie on the near field after the harvest, in summer and autumn: the seasons whose
// colors have strawBale (shade, middle and light). A bale is about 1.5 m across. They lie in a few
// rows across the field, about one every BALE_SPACING_METERS in a row.
const BALE_METERS = 1.5;
const BALE_SPACING_METERS = 25;
const BALE_ROW_METERS = [80, 95, 115, 140, 170];

function drawStrawBales(colors, fromX, toX) {
  if (colors.strawBale === undefined) {
    return;
  }
  const [shade, middle, light] = colors.strawBale;
  BALE_ROW_METERS.forEach((meters, baleRow) => {
    const groundY = toFinePixel(getGroundYAt(meters));
    const stepsPerMeter = getStepsPerMeter(groundY);
    const radius = Math.max(FINE_PIXEL, toFinePixel((BALE_METERS / 2) * stepsPerMeter));
    const baleChance = 1 / (BALE_SPACING_METERS * stepsPerMeter);
    for (let x = Math.floor(fromX - radius); x < toX + radius; x += 1) {
      if (pseudoRandom(x + worldOffsetX, 120 + baleRow) >= baleChance) {
        continue;
      }
      // The bale in shade, the lit part moved up and left, and a light spot where the sun hits it.
      ctx.fillStyle = shade;
      drawCircle(x, groundY - radius, radius);
      ctx.fillStyle = middle;
      drawCircle(x - FINE_PIXEL, groundY - radius - FINE_PIXEL, radius - FINE_PIXEL);
      ctx.fillStyle = light;
      ctx.fillRect(x - toFinePixel(radius / 2), groundY - toFinePixel(radius * 1.5), FINE_PIXEL, FINE_PIXEL);
    }
  });
}

// The fields of the place in a scene's own cached land, for a river or no water. getGroundTopY gives
// the ground in front of the scene.
export function drawFieldsOfPlace(colors, getGroundTopY) {
  const kind = getShownWaterKind();
  if (kind !== "river" && kind !== "none") {
    return;
  }
  drawFarFields(colors, 0, WIDTH, (x) => getWaterTopY(x, getGroundTopY(x)), getGroundTopY);
}

// The rocks and the seaweed along a sea shore, on the edge of the ground in front (getGroundTopY).
// getWaterTopY gives where the water starts: in a join next to land with no water, the rocks stop
// where the water ends. The light comes from the left.
export function drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY = () => HORIZON_Y) {
  if (getShownWaterKind() !== "sea") {
    return;
  }
  for (let x = Math.floor(fromX); x < toX; x += 1) {
    const groundY = getGroundTopY(x);
    if (groundY - getWaterTopY(x) < 4) {
      continue;
    }
    // Seaweed lies along the water's edge in most places.
    if (pseudoRandom(x, 67) < 0.7) {
      ctx.fillStyle = colors.seaweed;
      ctx.fillRect(x, groundY - FINE_PIXEL, 1, FINE_PIXEL);
    }
    // pseudoRandom picks where a rock lies, and how big, the same in every frame.
    if (pseudoRandom(x, 68) > 0.16) {
      continue;
    }
    const width = 1.5 + toFinePixel(pseudoRandom(x, 69) * 2.5);
    const height = 1 + toFinePixel(pseudoRandom(x, 70) * 1.5);
    const topY = groundY + 1 - height;
    ctx.fillStyle = colors.seaRock;
    ctx.fillRect(x, topY, width, height);
    ctx.fillStyle = colors.seaRockLight;
    ctx.fillRect(x, topY, width - FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, topY, FINE_PIXEL, height - FINE_PIXEL);
    ctx.fillStyle = colors.seaRockShade;
    ctx.fillRect(x + width - FINE_PIXEL, topY + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
    if (colors.seaRockSnow !== undefined) {
      ctx.fillStyle = colors.seaRockSnow;
      ctx.fillRect(x + FINE_PIXEL, topY - FINE_PIXEL, width - 2 * FINE_PIXEL, FINE_PIXEL);
    }
  }
}
