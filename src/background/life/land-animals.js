// The animals on land: a deer in the winter snow, a hare by day and a fox at night in the winter snow,
// and a squirrel in autumn. They follow the weather and the time: in a storm they all hide.
// The other animals: water-animals.js, insects.js and birds.js.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { drawColorPicture, mirrorPicture, turnPictureLeft } from "../drawing/shapes.js";
import { drawNothing, makeModel } from "../drawing/models.js";
import { getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { isNight } from "../sky/sky-colors.js";

// The deer's colors by day. The night tint darkens them like the rest of the scene.
const DEER_COLORS = {
  body: "#8a5a3a",
  back: "#6e4630",
  legs: "#5e3a26",
  belly: "#e8dcc8",
  dark: "#2a1a12",
};

// One character per fine pixel: b is the brown body, s its darker back, l the darker legs, w the light
// belly and tail, and d the dark nose, eye, ear tips and hooves. It faces left. Both pictures have the
// same height, so the hooves stay on the snow. The deer is about 1.8 m long and 1.5 m tall with its
// head up, at its place in the snow (see sizes.js).
const DEER_HEAD_UP = [
  "..d.d...................",
  "..bdb...................",
  ".bbbbb..................",
  "dbdbbb..................",
  "bbbbbb..................",
  "...bbbs.................",
  "....bbbs................",
  "....bbbbssssssssssssss..",
  "....bbbbbbbbbbbbbbbbbbww",
  "....bbbbbbbbbbbbbbbbbbbw",
  "....bbbbbbbbbbbbbbbbbbb.",
  ".....bbbbbbbbbbbbbbbbbb.",
  ".....wwwwwwwwwwwwbbbbbb.",
  ".....bb.bb.......bbb.bb.",
  ".....bl.bl.......bl..bl.",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....l..l.........l..l..",
  ".....d..d.........d..d..",
];
const DEER_GRAZING = [
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "........................",
  "......ssssssssssssssss..",
  ".....sbbbbbbbbbbbbbbbbww",
  "....bbbbbbbbbbbbbbbbbbbw",
  "...bbbbbbbbbbbbbbbbbbbb.",
  "..bbb.bbbbbbbbbbbbbbbbb.",
  "..bb..wwwwwwwwwwwbbbbbb.",
  ".bb..bb.bb.......bbb.bb.",
  ".bb..bl.bl.......bl..bl.",
  "dbb..l..l.........l..l..",
  "bbbb.l..l.........l..l..",
  "dbdb.l..l.........l..l..",
  ".bb..l..l.........l..l..",
  ".....d..d.........d..d..",
];
// The deer grazes, and lifts its head for DEER_LOOK_SECONDS in every DEER_LOOP_SECONDS.
const DEER_LOOP_SECONDS = 12;
const DEER_LOOK_SECONDS = 3;
const DEER_WIDTH = DEER_HEAD_UP[0].length * FINE_PIXEL;
const DEER_HEIGHT = DEER_HEAD_UP.length * FINE_PIXEL;

// In a storm, the deer goes into the forest.
function drawDeer(x, baseY, time, sky) {
  if (isTooStormyToBeOut()) {
    return;
  }
  const colors = tintColors(DEER_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = {
    b: colors.body,
    s: colors.back,
    l: colors.legs,
    w: colors.belly,
    d: colors.dark,
  };
  let rows = DEER_GRAZING;
  if (time % DEER_LOOP_SECONDS < DEER_LOOK_SECONDS) {
    rows = DEER_HEAD_UP;
  }
  drawColorPicture(rows, palette, x, baseY - DEER_HEIGHT, FINE_PIXEL);
}

// The deer as a model, so it can be dragged in the edit mode. It moves its head, so it is drawn in
// every frame. x is its left side and baseY the bottom of its hooves.
export function makeDeerModel(name, x, baseY) {
  const box = {
    left: x,
    top: baseY - DEER_HEIGHT,
    width: Math.ceil(DEER_WIDTH),
    height: Math.ceil(DEER_HEIGHT),
  };
  const drawEachFrame = (colors, time, sky) => drawDeer(x, baseY, time, sky);
  return makeModel(name, box, drawNothing, "front", drawEachFrame);
}

// In the winter snow, a brown hare hops across by day, and a red fox trots across at night. (A white
// mountain hare would be true to nature too, but it does not show on the snow.) Each leaves tracks.
// One character per fine pixel: w is the hare's brown fur, r the fox's red fur, d the dark ear tips
// and legs, and l the fox's light tail tip. They face left, and are mirrored to run to the right.
const SNOW_ANIMAL_COLORS = {
  brown: "#9a7a5a",
  red: "#c8642a",
  dark: "#2a2420",
  light: "#f2ead8",
  track: "#b8c6d8",
};
// prettier-ignore
const HARE_PICTURES = [
  [
    "d.......",
    "w.......",
    "ww......",
    "dwwwwww.",
    ".wwwwwww",
    "..d...d.",
  ],
  [
    "d.........",
    "w.........",
    "ww........",
    "dwwwwwwww.",
    "..wwwwww..",
    ".d......d.",
  ],
];
// prettier-ignore
const FOX_PICTURES = [
  [
    "d..........",
    "rr.........",
    "rrrrrrrrr..",
    "..rrrrrrrrl",
    "..d.d..d.d.",
  ],
  [
    "d..........",
    "rr.........",
    "rrrrrrrrr..",
    "..rrrrrrrrl",
    "...d.d.d.d.",
  ],
];
// The bottom of their feet. A hare is about 0.5 m long and a fox about 0.9 m (see sizes.js).
const SNOW_ANIMAL_Y = 166;
// speed is in grid steps per second. Each one crosses the scene, waits off the screen until
// loopSeconds are over, and comes back.
const HARE = { pictures: HARE_PICTURES, speed: 3, loopSeconds: 160 };
const FOX = { pictures: FOX_PICTURES, speed: 4, loopSeconds: 130 };
// A hop of the hare takes this long: half of it in the air, half on the snow.
const HOP_SECONDS = 0.6;
// One pair of prints every TRACK_SPACING grid steps behind the animal.
const TRACK_SPACING = 4;
// It comes in from this far off the left edge.
const SNOW_ANIMAL_START_X = -20;

export function drawSnowAnimal(time, sky) {
  if (isTooStormyToBeOut()) {
    return;
  }
  let animal = HARE;
  if (isNight(sky)) {
    animal = FOX;
  }
  const colors = tintColors(SNOW_ANIMAL_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const secondsInLoop = time % animal.loopSeconds;
  let x = SNOW_ANIMAL_START_X + secondsInLoop * animal.speed;
  let lift = 0;
  let frame = Math.floor(time * 4) % 2;
  if (animal === HARE) {
    // The hare moves only while it is in the air, and goes up and down in an arc.
    const hop = Math.floor(secondsInLoop / HOP_SECONDS);
    const hopShare = Math.min(1, ((secondsInLoop % HOP_SECONDS) / HOP_SECONDS) * 2);
    x = SNOW_ANIMAL_START_X + (hop + hopShare) * animal.speed * HOP_SECONDS;
    lift = toFinePixel(Math.sin(hopShare * Math.PI) * 1.5);
    frame = 0;
    if (hopShare < 1) {
      frame = 1;
    }
  }

  // The tracks lie behind it, from where it came in.
  ctx.fillStyle = colors.track;
  for (let trackX = SNOW_ANIMAL_START_X; trackX < x - 4; trackX += TRACK_SPACING) {
    ctx.fillRect(toFinePixel(trackX), SNOW_ANIMAL_Y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(toFinePixel(trackX + 1), SNOW_ANIMAL_Y, FINE_PIXEL, FINE_PIXEL);
  }
  if (x > WIDTH + 20) {
    return;
  }
  const rows = mirrorPicture(animal.pictures[frame]);
  const palette = { w: colors.brown, r: colors.red, d: colors.dark, l: colors.light };
  const y = toFinePixel(SNOW_ANIMAL_Y - rows.length * FINE_PIXEL - lift);
  drawColorPicture(rows, palette, toFinePixel(x), y, FINE_PIXEL);
}

// A red squirrel in autumn: it runs along the hill to the small birch, climbs its trunk, clings there,
// comes down head first, runs back, and sits up and looks around. By day only, and not in the rain
// or a storm. One character per fine pixel: r is the red-brown fur, t the bushy tail, w the light
// belly and d the eye. It faces right, and is mirrored on the way back. It is about 0.4 m long with
// its tail (see docs/sizes.md).
const SQUIRREL_COLORS = { fur: "#b8582a", tail: "#c8703a", belly: "#f0dcc0", eye: "#1a120c" };
// prettier-ignore
const SQUIRREL_RUNNING = [
  [
    "tt......",
    "t...rrd.",
    "t.rrrrrr",
    ".rr..r..",
  ],
  [
    "tt......",
    "t...rrd.",
    "trrrrrrr",
    "..r..rr.",
  ],
];
// prettier-ignore
const SQUIRREL_SITTING = [
  "tt..rr.",
  "t..rrdr",
  "tt.rw..",
  ".t.rw..",
  ".ttrr..",
];
// The way it runs, in grid steps, and the bottom of its feet.
const SQUIRREL_WAY = { fromX: 66, toX: 96, groundY: 171 };
// The trunk of the small birch ("small yellow tree" in seasons/autumn.js): its middle, and how many
// steps the squirrel climbs. The crown starts about 11 steps up.
const SQUIRREL_TRUNK = { x: 98, climbSteps: 7 };
const SQUIRREL_RUN_SECONDS = 2.5;
const SQUIRREL_CLIMB_SECONDS = 1.5;
const SQUIRREL_CLING_SECONDS = 2;
const SQUIRREL_SIT_SECONDS = 4;

// Where the squirrel is at a moment of its loop: its picture, and its left and bottom edges in grid
// steps. The loop: run right, climb up, cling, climb down, run back, sit.
export function getSquirrelPose(time) {
  const runFrame = SQUIRREL_RUNNING[Math.floor(time * 8) % 2];
  const wayLength = SQUIRREL_WAY.toX - SQUIRREL_WAY.fromX;
  const groundY = SQUIRREL_WAY.groundY;
  // The climbing picture is 2 steps wide, so this puts it on the middle of the trunk.
  const trunkX = SQUIRREL_TRUNK.x - 1;
  const topY = groundY - SQUIRREL_TRUNK.climbSteps;
  const loopSeconds =
    2 * SQUIRREL_RUN_SECONDS +
    2 * SQUIRREL_CLIMB_SECONDS +
    SQUIRREL_CLING_SECONDS +
    SQUIRREL_SIT_SECONDS;
  let seconds = time % loopSeconds;

  if (seconds < SQUIRREL_RUN_SECONDS) {
    const x = SQUIRREL_WAY.fromX + (seconds / SQUIRREL_RUN_SECONDS) * wayLength;
    return { rows: runFrame, x, bottomY: groundY };
  }
  seconds -= SQUIRREL_RUN_SECONDS;
  if (seconds < SQUIRREL_CLIMB_SECONDS) {
    const bottomY = groundY - (seconds / SQUIRREL_CLIMB_SECONDS) * SQUIRREL_TRUNK.climbSteps;
    return { rows: turnPictureLeft(runFrame), x: trunkX, bottomY };
  }
  seconds -= SQUIRREL_CLIMB_SECONDS;
  if (seconds < SQUIRREL_CLING_SECONDS) {
    return { rows: turnPictureLeft(SQUIRREL_RUNNING[0]), x: trunkX, bottomY: topY };
  }
  seconds -= SQUIRREL_CLING_SECONDS;
  if (seconds < SQUIRREL_CLIMB_SECONDS) {
    // Head first: the picture faces left, so the turn puts the head at the bottom.
    const bottomY = topY + (seconds / SQUIRREL_CLIMB_SECONDS) * SQUIRREL_TRUNK.climbSteps;
    return { rows: turnPictureLeft(mirrorPicture(runFrame)), x: trunkX, bottomY };
  }
  seconds -= SQUIRREL_CLIMB_SECONDS;
  if (seconds < SQUIRREL_RUN_SECONDS) {
    const x = SQUIRREL_WAY.toX - (seconds / SQUIRREL_RUN_SECONDS) * wayLength;
    return { rows: mirrorPicture(runFrame), x, bottomY: groundY };
  }
  return { rows: mirrorPicture(SQUIRREL_SITTING), x: SQUIRREL_WAY.fromX, bottomY: groundY };
}

export function drawSquirrel(time, sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || isTooStormyToBeOut()) {
    return;
  }
  const pose = getSquirrelPose(time);
  const colors = tintColors(SQUIRREL_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = { r: colors.fur, t: colors.tail, w: colors.belly, d: colors.eye };
  const x = toFinePixel(pose.x);
  const y = toFinePixel(pose.bottomY - pose.rows.length * FINE_PIXEL);
  drawColorPicture(pose.rows, palette, x, y, FINE_PIXEL);
}
