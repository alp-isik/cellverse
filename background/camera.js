// The camera: the four seasons stand side by side in one world, with a join between each two of them
// (see joins.js). The camera shows one part of the world. When the season changes, it slides to the
// new season, the short way around. In tour mode (?tour in the address) it glides around on its own.
//
// The sky, each season and each join are drawn on their own hidden canvas (a layer),
// FRAMES_PER_SECOND times per second. While the camera moves, the layers are put together
// at the screen's own frame rate, so the slide looks smooth.

// The seasons in the order they stand in the world, from left to right. After spring comes summer again.
const SEASON_ORDER = ["summer", "autumn", "winter", "spring"];
const SLIDE_SECONDS_PER_SEASON = 2.5;
const TOUR_SECONDS_PER_SEASON = 20;
// From one season to the next in the world, in grid steps: a season and the join after it.
const WORLD_SPACING = WIDTH + JOIN_WIDTH;

// position counts seasons from the start of SEASON_ORDER: 0 shows summer, 1 shows autumn, and 0.5 is
// half way, in the join between them. During a slide it can go below 0 or past 3, because the world
// goes around: -1 and 3 both show spring.
const camera = {
  position: null,
  targetIndex: 0,
  slideFrom: 0,
  slideTo: 0,
  slideStartTime: 0,
  slideSeconds: 0,
  isTouring: false,
  tourStartPosition: 0,
  tourStartTime: 0,
};

const skyLayer = makeLayer();
// One layer for each season and each join. A layer is made the first time its piece shows.
const pieceLayers = {};

function isTourMode() {
  if (getTestValue("tour") !== null) {
    return true;
  }
  return false;
}

function isCameraMoving() {
  if (camera.isTouring || camera.slideSeconds > 0) {
    return true;
  }
  return false;
}

// The place in SEASON_ORDER for any index. The world goes around, so -1 and 3 are both spring (3).
function getSeasonIndex(index) {
  const length = SEASON_ORDER.length;
  return ((index % length) + length) % length;
}

function getSeasonAt(index) {
  return SEASON_ORDER[getSeasonIndex(index)];
}

// The position closest to fromPosition that shows the season, so the camera takes the short way.
// When both ways are as long, it goes right.
function getClosestPosition(fromPosition, seasonIndex) {
  const length = SEASON_ORDER.length;
  let position = seasonIndex;
  while (position <= fromPosition - length / 2) {
    position += length;
  }
  while (position > fromPosition + length / 2) {
    position -= length;
  }
  return position;
}

function startSlide(seasonIndex, time) {
  camera.targetIndex = seasonIndex;
  camera.slideFrom = camera.position;
  camera.slideTo = getClosestPosition(camera.position, seasonIndex);
  camera.slideStartTime = time;
  camera.slideSeconds = Math.abs(camera.slideTo - camera.slideFrom) * SLIDE_SECONDS_PER_SEASON;
}

// Moves the camera for this frame and returns its position. season is the season the clock shows.
function updateCamera(season, time) {
  const seasonIndex = SEASON_ORDER.indexOf(season);
  if (camera.position === null) {
    camera.position = seasonIndex;
    camera.targetIndex = seasonIndex;
  }

  if (isTourMode()) {
    if (!camera.isTouring) {
      camera.isTouring = true;
      camera.tourStartPosition = camera.position;
      camera.tourStartTime = time;
    }
    const glide = (time - camera.tourStartTime) / TOUR_SECONDS_PER_SEASON;
    camera.position = (camera.tourStartPosition + glide) % SEASON_ORDER.length;
    return camera.position;
  }

  // The season changed, or the tour just ended: slide to the season.
  if (camera.isTouring || seasonIndex !== camera.targetIndex) {
    camera.isTouring = false;
    startSlide(seasonIndex, time);
  }

  if (camera.slideSeconds > 0) {
    const progress = (time - camera.slideStartTime) / camera.slideSeconds;
    if (progress >= 1) {
      camera.position = getSeasonIndex(camera.slideTo);
      camera.slideSeconds = 0;
    } else {
      camera.position = camera.slideFrom + (camera.slideTo - camera.slideFrom) * easeInOut(progress);
    }
  }
  return camera.position;
}

// Where a season stands in the world, for its mountains. It is the same for a season every time
// around the world, so its cached land never has to change.
function getSeasonWorldX(index) {
  return getSeasonIndex(index) * WORLD_SPACING;
}

// Draws a season's scene on its layer. offsetX is where the scene is on the screen right now.
// The sun and moon stay in the sky, so their reflection on the water moves with the scene.
function drawSeasonPiece(index, offsetX, view) {
  const season = getSeasonAt(index);
  const scene = SCENES[season];
  const groundColors = tintColors(scene.colors, view.skyColors.tint, view.skyColors.tintAmount);
  const sceneLight = { x: view.lightPosition.x - offsetX, y: view.lightPosition.y };
  worldOffsetX = getSeasonWorldX(index);
  scene.draw(groundColors, view.time, { colors: view.skyColors, lightPosition: sceneLight });
  worldOffsetX = 0;
}

// Draws the join after the season at index on its layer.
function drawJoinPiece(index, view) {
  const leftSeason = getSeasonAt(index);
  const rightSeason = getSeasonAt(index + 1);
  const leftColors = tintColors(SCENES[leftSeason].colors, view.skyColors.tint, view.skyColors.tintAmount);
  const rightColors = tintColors(SCENES[rightSeason].colors, view.skyColors.tint, view.skyColors.tintAmount);
  // The right season's world x is one spacing after the left one's, also where the world goes around,
  // so the mountains of both sides line up.
  const leftWorldX = getSeasonWorldX(index);
  drawJoin(leftSeason, rightSeason, leftColors, rightColors, view.time, leftWorldX, leftWorldX + WORLD_SPACING);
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
        drawJoinPiece(piece.index, view);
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
    const name = getSeasonAt(index) + "-" + getSeasonAt(index + 1);
    pieces.push({ name: name, isJoin: true, index: index, worldX: index * WORLD_SPACING + WIDTH, width: JOIN_WIDTH });
  }
  for (let index = firstIndex - 1; index <= firstIndex + 1; index++) {
    pieces.push({ name: getSeasonAt(index), isJoin: false, index: index, worldX: index * WORLD_SPACING, width: WIDTH });
  }
  return pieces;
}

// Puts the sky and the part of the world the camera shows on the screen. view holds skyColors, time,
// lightPosition and round, which counts how often the layers were drawn.
function drawWorld(position, view) {
  // The camera's left edge in the world, rounded to whole fine pixels, so the pieces stay sharp.
  const cameraX = toFinePixel(position * WORLD_SPACING);
  drawLayerAt(skyLayer, 0);

  getPiecesNear(Math.floor(cameraX / WORLD_SPACING)).forEach((piece) => {
    const offsetX = piece.worldX - cameraX;
    // Skip a piece that is not on the screen.
    if (offsetX >= WIDTH || offsetX + piece.width <= 0) {
      return;
    }
    drawLayerAt(getPieceLayer(piece, offsetX, view), offsetX);
  });
}
