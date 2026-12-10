// People who walk across the front of each season: 5 adults and 3 kids, in small groups, and a dog.
// They are our own little characters, seen from the side, drawn in code at their real size (see
// sizes.js). Their legs and arms swing as they walk.
// They dress for the season and the weather (see clothes.js). In the rain they carry umbrellas. At
// night fewer people walk, late at night no one, and in a storm everyone stays home. The older couple
// now and then sits on the bench in the middle of a scene. Where there is no bench, it strolls on slower.

import { getCurrentHour, getPageTime } from "../../core/time.js";
import { FINE_PIXEL, HEIGHT, SCENE_MARGIN, WIDTH, ctx, getCachedCanvas, toFinePixel } from "../drawing/canvas.js";
import { mixColors, tintColors } from "../drawing/colors.js";
import { wrap } from "../drawing/math.js";
import { BENCH_BOX, BENCH_GROUND_Y, BENCH_SCENES } from "../drawing/bench.js";
import { drawModels, drawModelsEachFrame, getModelBox, isShownAtPlace } from "../drawing/models.js";
import { drawLine } from "../drawing/shapes.js";
import { getStepsPerMeter, metersToSteps } from "../drawing/sizes.js";
import { getShownTemperature, getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { JOIN_WIDTH, WORLD_SPACING } from "../world/layout.js";
import { isNight } from "../sky/sky-colors.js";
import { getClothesKind, getOutfit } from "./clothes.js";

// How tall a person is, in meters.
const ADULT_METERS = 1.75;
const KID_METERS = 1.2;

// Each person: kid or adult, hair and skin, trousers (or tights under a skirt), an umbrella for the
// rain, its group, and how far it walks behind the first one of its group, in meters. hairStyle is
// "short", "long" (down to the shoulders), "ponytail" or "bun" (see drawHairStyle). skirt is the color
// of a skirt, or null for none. The clothes for each season are in WARDROBES (clothes.js), in the same
// order.
// prettier-ignore
const PEOPLE = [
  { isKid: false, hair: "#1e1612", hairStyle: "short", skin: "#8d5a3b", trousers: "#3a3a42", skirt: null, umbrella: "#2f5a8a", group: 0, gap: 0 },
  { isKid: false, hair: "#5a3a26", hairStyle: "long", skin: "#c98f63", trousers: "#2a2a30", skirt: null, umbrella: "#c8423a", group: 0, gap: 0.9 },
  { isKid: false, hair: "#3a2a20", hairStyle: "short", skin: "#f1c7a0", trousers: "#2f3a4a", skirt: null, umbrella: "#e8c23a", group: 1, gap: 0 },
  { isKid: true, hair: "#c8923a", hairStyle: "short", skin: "#f1c7a0", trousers: "#3a4a6a", skirt: null, umbrella: "#e06a8a", group: 1, gap: 1 },
  { isKid: true, hair: "#3a2a20", hairStyle: "ponytail", skin: "#f1c7a0", trousers: "#4a3a5a", skirt: "#3f5aa8", umbrella: "#4f9a5a", group: 1, gap: 2 },
  { isKid: true, hair: "#1e1612", hairStyle: "short", skin: "#c98f63", trousers: "#2f3a4a", skirt: null, umbrella: "#3f7fc4", group: 2, gap: 0 },
  { isKid: false, hair: "#8a8a8a", hairStyle: "short", skin: "#f1c7a0", trousers: "#3a3a42", skirt: null, umbrella: "#2a2a30", group: 3, gap: 0 },
  { isKid: false, hair: "#c4c4c4", hairStyle: "bun", skin: "#e2b08a", trousers: "#3a3036", skirt: "#4a4a5e", umbrella: "#6a3a5a", group: 3, gap: 0.8 },
];
// The way each person walks, in the order of PEOPLE, so they do not look copied: stride is the step
// length next to a normal step (a longer step is a slower pace at the same speed), armSwing how far
// the arms swing next to a normal swing, hops makes a kid go up 1 fine pixel in each step,
// handsInPockets keeps the arms still with the hands out of sight, and hasBag puts a bag in the near hand.
const WALKS = [
  { stride: 1.1, armSwing: 0.6, hops: false, handsInPockets: false, hasBag: false },
  { stride: 0.9, armSwing: 1.2, hops: false, handsInPockets: false, hasBag: false },
  { stride: 1, armSwing: 1, hops: false, handsInPockets: false, hasBag: true },
  { stride: 1, armSwing: 1.4, hops: true, handsInPockets: false, hasBag: false },
  { stride: 0.85, armSwing: 1, hops: true, handsInPockets: false, hasBag: false },
  { stride: 1.15, armSwing: 1.2, hops: false, handsInPockets: false, hasBag: false },
  { stride: 0.8, armSwing: 0, hops: false, handsInPockets: true, hasBag: false },
  { stride: 0.75, armSwing: 0.7, hops: false, handsInPockets: false, hasBag: true },
];

// The couple of group 0 walks a dog on a leash, a bit ahead of them. They are the ones who also walk
// in the evening and in the rain, like dog owners do. gap is in meters, and less than 0 is ahead.
const DOG = { group: 0, gap: -1.4, fur: "#2e2622", dark: "#151110", leash: "#c8423a" };
const DOG_STEP_METERS = 0.3;

// Each group: where it starts, in grid steps, its speed in meters per second, and its way (1 is to
// the right, -1 to the left). A family with kids walks slower than 2 adults.
const GROUPS = [
  { startX: 220, speed: 1.3, direction: -1 },
  { startX: 40, speed: 1, direction: 1 },
  { startX: 120, speed: 1.5, direction: 1 },
  { startX: 300, speed: 1.1, direction: -1 },
];
// Where the people walk: the bottom of their feet, near the front of the scene.
const WALK_Y = 177;
// The older couple (group 3) now and then sits on the bench in the middle of a scene, at the same moment
// in every scene, so a walker that goes from one scene into the next is at the same spot in both. x is
// where the first of them stops: on the left half of the bench. The second one, a gap behind, gets
// the right half. Their walk clock stands still while they stop (see getWalkClock).
const STOP = { group: 3, x: BENCH_BOX.left + 4.5 };
// How long the couple stops in each round, in seconds. 0 is a round they walk past. The list looks
// random, so the stops do not come like clockwork. After the last round it starts again.
const STOP_SECONDS_EACH_ROUND = [20, 0, 14, 28, 0, 0, 11, 0, 25, 17, 0, 30];
const ALL_STOPS_SECONDS = STOP_SECONDS_EACH_ROUND.reduce((sum, seconds) => sum + seconds, 0);
// The stretch on each side of the stop where the couple slows down when it cannot sit. Both of them
// stay inside the scene on it (the stop is near the middle, at x 160 of 320), also a walker 3 m behind,
// so the joins, where one scene hands the walkers over to the next, never see the slow part.
const STROLL_STEPS = 120;
// Where there is a bench, the couple leaves the path on a slope up to the grass behind the bench,
// walks along behind it, sits, and goes down to the path again on the other side. The feet are at
// BEHIND_BENCH_Y behind the bench, and back on WALK_Y SLOPE_TO steps beside it. The slope is short, so
// a walker on it is in front of the tulips by the spring bench and the path light at x 176: the
// walkers are drawn after them.
const BEHIND_BENCH_Y = BENCH_GROUND_Y - FINE_PIXEL;
const SLOPE_TO = 6;
// Sitting, the shoulders are about this high above the ground, and from behind they are this wide.
const SEATED_SHOULDER_METERS = 1.1;
const SHOULDER_METERS = 0.45;
// How far a person gets with one step, in meters. The legs swing once for each step.
const ADULT_STEP_METERS = 0.7;
const KID_STEP_METERS = 0.5;
// The head is this share of the height. A kid's head is bigger next to its body.
const ADULT_HEAD_SHARE = 0.14;
const KID_HEAD_SHARE = 0.19;
// How far the legs and arms swing to each side, as an angle.
const LEG_SWING = 0.4;
const ARM_SWING = 0.5;
// With the hands in the pockets, the arm hangs this share of its length, to the hip.
const POCKET_ARM_SHARE = 0.7;
const SHOE_COLOR = "#2a2422";
// A paper shopping bag.
const BAG_COLOR = "#c8a26a";
// Below this temperature in degrees C, the breath shows as a small white cloud.
const BREATH_TEMPERATURE = 3;
// Each person breathes out once in this many seconds, and the cloud shows for the first part of it.
const BREATH_SECONDS = 3;
const BREATH_SHOW_SHARE = 0.4;

// True when it is cold enough to see the breath. Without the network the temperature is not known,
// and then only winter counts as cold.
function isBreathVisible(season) {
  const temperature = getShownTemperature();
  if (temperature === null && season === "winter") {
    return true;
  }
  if (temperature !== null && temperature < BREATH_TEMPERATURE) {
    return true;
  }
  return false;
}

// The groups in the order they stay out in the evening: the couple with the dog (0) longest, then the
// older couple (3), the family (1), and the kid (2), who goes home first. The morning is the same.
const GROUPS_BY_TIME_OUT = [0, 3, 1, 2];

// The groups that walk at this hour. The park fills up from 5 and empties from 20: one more group
// each hour, all 4 from 7 to 20, and none from 23 to 5. In the rain, at most 2 go out.
export function getGroupsOut(hour) {
  let count = 0;
  if (hour >= 7 && hour < 20) {
    count = GROUPS.length;
  } else if (hour >= 5 && hour < 7) {
    count = Math.floor(hour - 5) + 1;
  } else if (hour >= 20 && hour < 23) {
    count = 23 - Math.floor(hour);
  }
  if (getWeatherLook().rain > 0) {
    count = Math.min(count, 2);
  }
  return GROUPS_BY_TIME_OUT.slice(0, count);
}

// Where a walker of a group is in the x of its season: the group's place, minus the walker's gap
// behind the first one, in meters. A group walks off one side of its season, through the join next to
// it, and on into the next season. Its loop is one season and one join long (WORLD_SPACING), half a
// join past each edge. So where it leaves a join, the same walker of the season on the other side
// comes in at the same spot (see drawJoinPiece in camera.js), and nobody vanishes or pops up in view.
// canSit is true where the scene has a bench the couple can sit on (see getWalkClock).
export function getWalkerX(groupIndex, gap, time, canSit) {
  const group = GROUPS[groupIndex];
  const stepsPerMeter = getStepsPerMeter(WALK_Y);
  const walkedSteps = getWalkClock(groupIndex, time, canSit).seconds * group.speed * stepsPerMeter * group.direction;
  const groupX = wrap(group.startX + walkedSteps, WORLD_SPACING);
  return groupX - JOIN_WIDTH / 2 - gap * stepsPerMeter * group.direction;
}

// How long a group has walked by time, in seconds, and if it stands still now: { seconds, isStopped }.
// For the couple that stops (STOP), each round has a stretch around STOP.x, STROLL_STEPS on each side,
// that takes the walk time plus that round's stop (STOP_SECONDS_EACH_ROUND). Where the couple canSit,
// it walks to the stop, sits, and walks on. Where it cannot, it strolls the whole stretch slower. So
// the couple only stops at a real bench, and leaves the stretch at the same moment in every scene.
export function getWalkClock(groupIndex, time, canSit) {
  if (groupIndex !== STOP.group) {
    return { seconds: time, isStopped: false };
  }
  const group = GROUPS[groupIndex];
  const stepsPerSecond = group.speed * getStepsPerMeter(WALK_Y);
  const loopSeconds = WORLD_SPACING / stepsPerSecond;
  const halfStretchSeconds = STROLL_STEPS / stepsPerSecond;
  // When the group first reaches the start of the stretch, from time 0 (see getWalkerX).
  const stopGroupX = STOP.x + JOIN_WIDTH / 2;
  const stepsToStop = wrap((stopGroupX - group.startX) * group.direction, WORLD_SPACING);
  const firstStretch = stepsToStop / stepsPerSecond - halfStretchSeconds;
  // How many times the whole list of rounds has passed, and how far into the list time is now.
  const roundCount = STOP_SECONDS_EACH_ROUND.length;
  const listSeconds = ALL_STOPS_SECONDS + roundCount * loopSeconds;
  const lists = Math.floor((time - firstStretch) / listSeconds);
  let intoList = time - firstStretch - lists * listSeconds;
  let walkedSeconds = firstStretch + lists * roundCount * loopSeconds;
  // Each round: the stretch, then the rest of the loop.
  const restSeconds = loopSeconds - 2 * halfStretchSeconds;
  for (const stopSeconds of STOP_SECONDS_EACH_ROUND) {
    const stretchSeconds = 2 * halfStretchSeconds + stopSeconds;
    if (intoList < stretchSeconds) {
      const onStretch = walkStretch(intoList, halfStretchSeconds, stopSeconds, canSit);
      return { seconds: walkedSeconds + onStretch.seconds, isStopped: onStretch.isStopped };
    }
    intoList -= stretchSeconds;
    walkedSeconds += 2 * halfStretchSeconds;
    if (intoList < restSeconds) {
      return { seconds: walkedSeconds + intoList, isStopped: false };
    }
    intoList -= restSeconds;
    walkedSeconds += restSeconds;
  }
  // Rounding can leave a tiny rest at the very end of the list: that is the start of the next one.
  return { seconds: walkedSeconds, isStopped: false };
}

// The walk clock on the stretch around a stop, from its start: { seconds walked, isStopped }.
function walkStretch(intoStretch, halfStretchSeconds, stopSeconds, canSit) {
  if (!canSit) {
    const slowShare = (2 * halfStretchSeconds) / (2 * halfStretchSeconds + stopSeconds);
    return { seconds: intoStretch * slowShare, isStopped: false };
  }
  if (intoStretch < halfStretchSeconds) {
    return { seconds: intoStretch, isStopped: false };
  }
  if (intoStretch < halfStretchSeconds + stopSeconds) {
    return { seconds: halfStretchSeconds, isStopped: true };
  }
  return { seconds: intoStretch - stopSeconds, isStopped: false };
}

// Where the feet of a walker at x are, in y. The couple that stops leaves the path where there is a
// bench, when canSit, to sit on it (see SLOPE_TO). The others stay on the path.
export function getFootY(groupIndex, x, canSit) {
  if (groupIndex !== STOP.group || !canSit) {
    return WALK_Y;
  }
  // How far x is beside the bench, on either side. Less than 0 is behind it.
  const besideBench = Math.max(BENCH_BOX.left - x, x - (BENCH_BOX.left + BENCH_BOX.width));
  if (besideBench >= SLOPE_TO) {
    return WALK_Y;
  }
  if (besideBench <= 0) {
    return BEHIND_BENCH_Y;
  }
  // On a slope: share is 0 on the path and 1 behind the bench.
  const share = (SLOPE_TO - besideBench) / SLOPE_TO;
  return toFinePixel(WALK_Y + (BEHIND_BENCH_Y - WALK_Y) * share);
}

// Draws the people of a scene, of its season. Each scene draws its own walkers, in the clothes of its
// scene and season (see clothes.js). shiftX moves them, so a join can draw the people of the scene
// next to it in its own x.
export function drawPeople(season, sceneName, time, sky, shiftX = 0) {
  if (isTooStormyToBeOut()) {
    return;
  }
  const groupsOut = getGroupsOut(getCurrentHour(getPageTime()));
  const hasUmbrellas = getWeatherLook().rain > 0;
  const isCold = isBreathVisible(season);
  const isDark = isNight(sky);
  const clothesKind = getClothesKind(season, sceneName, isDark);
  // The couple stops only at a bench, and not in the snow: else it strolls on (see getWalkClock).
  const canSit = BENCH_SCENES.includes(sceneName) && getWeatherLook().snow === 0;

  // The people behind the bench first, so the people on the path walk in front of them.
  const walkers = [];
  PEOPLE.forEach((person, i) => {
    if (!groupsOut.includes(person.group)) {
      return;
    }
    const x = getWalkerX(person.group, person.gap, time, canSit);
    walkers.push({ person, i, x, footY: getFootY(person.group, x, canSit) });
  });
  const offPath = walkers.filter((walker) => walker.footY < WALK_Y);
  const onPath = walkers.filter((walker) => walker.footY === WALK_Y);
  const drawWalker = (walker) =>
    drawWalkerOfScene(walker, time, sky, { clothesKind, isDark, isCold, hasUmbrellas, canSit, shiftX });

  offPath.forEach(drawWalker);
  if (groupsOut.includes(DOG.group)) {
    const group = GROUPS[DOG.group];
    const dogColors = tintColors({ fur: DOG.fur, dark: DOG.dark, leash: DOG.leash }, sky.colors.tint, sky.colors.tintAmount);
    const dogX = getWalkerX(DOG.group, DOG.gap, time, canSit) + shiftX;
    const ownerX = getWalkerX(DOG.group, 0, time, canSit) + shiftX;
    drawDogOnLeash(dogColors, dogX, ownerX, time * group.speed, group.direction);
  }
  onPath.forEach(drawWalker);
}

// Draws one walker of drawPeople: { person, i (its place in PEOPLE), x (in the scene), footY }. scene
// holds what drawPeople worked out for the whole scene.
function drawWalkerOfScene(walker, time, sky, scene) {
  const { person, i, footY } = walker;
  const group = GROUPS[person.group];
  const clock = getWalkClock(person.group, time, scene.canSit);
  const walkedMeters = clock.seconds * group.speed;
  const x = walker.x + scene.shiftX;
  const outfit = getOutfit(i, person, scene.clothesKind, scene.isDark);
  // A bare arm is a shade darker than the skin, so it shows on a bare chest. The far arm and leg are
  // darker still.
  const dayColors = {
    ...outfit.colors,
    hair: person.hair,
    skin: person.skin,
    bareArm: mixColors(person.skin, "#000000", 0.12),
    backSkin: mixColors(person.skin, "#000000", 0.3),
    sleeve: mixColors(outfit.colors.top, "#000000", 0.2),
    backLeg: mixColors(outfit.colors.legs, "#000000", 0.3),
    shoes: SHOE_COLOR,
    umbrella: person.umbrella,
    umbrellaShade: mixColors(person.umbrella, "#000000", 0.3),
    bag: BAG_COLOR,
  };
  const colors = tintColors(dayColors, sky.colors.tint, sky.colors.tintAmount);
  // Where the person is in its breath, from 0 to 1. Each one breathes at its own moment.
  let breathShare = null;
  if (scene.isCold) {
    breathShare = ((time + i * 0.9) % BREATH_SECONDS) / BREATH_SECONDS;
  }
  const look = { shape: outfit.shape, hasUmbrella: scene.hasUmbrellas, breathShare, isStanding: clock.isStopped };
  ctx.save();
  if (footY < BENCH_GROUND_Y) {
    clipOutBench(scene.shiftX);
  }
  if (clock.isStopped && footY === BEHIND_BENCH_Y) {
    drawSeatedPerson(person, colors, outfit.shape, x);
  } else {
    drawPerson(person, WALKS[i], colors, look, x, footY, walkedMeters, group.direction);
  }
  ctx.restore();
}

// Lets nothing be drawn on the bench, from the top of its posts down, so a person behind it shows only
// above it. shiftX moves the bench like the people (see drawPeople).
function clipOutBench(shiftX) {
  ctx.beginPath();
  ctx.rect(-SCENE_MARGIN, 0, WIDTH + 2 * SCENE_MARGIN, HEIGHT);
  ctx.rect(BENCH_BOX.left + shiftX, BENCH_BOX.top - FINE_PIXEL, BENCH_BOX.width, BENCH_GROUND_Y - BENCH_BOX.top + FINE_PIXEL);
  ctx.clip("evenodd");
}

// An adult who sits on the bench, seen from behind, facing the view: the back of the head and the
// shoulders show above the backrest. The rest is behind the bench. x is the middle of the person.
function drawSeatedPerson(person, colors, shape, x) {
  const headSize = metersToSteps(ADULT_METERS * ADULT_HEAD_SHARE, BENCH_GROUND_Y);
  const shoulderWidth = metersToSteps(SHOULDER_METERS, BENCH_GROUND_Y);
  const shoulderY = BENCH_GROUND_Y - metersToSteps(SEATED_SHOULDER_METERS, BENCH_GROUND_Y);
  const centerX = toFinePixel(x);
  const leftX = centerX - toFinePixel(headSize / 2);
  const topY = shoulderY - headSize;

  // The back, from the shoulders down behind the backrest.
  ctx.fillStyle = shape.isBareTop ? colors.skin : colors.top;
  ctx.fillRect(centerX - toFinePixel(shoulderWidth / 2), shoulderY, shoulderWidth, BENCH_GROUND_Y - shoulderY);
  if (shape.hasScarf) {
    ctx.fillStyle = colors.knit;
    ctx.fillRect(leftX, shoulderY, headSize, FINE_PIXEL);
  }
  // The back of the head: hair, or a knit hat over the top half. A bun sits on top, a sun hat's brim
  // sticks out on both sides.
  ctx.fillStyle = colors.hair;
  ctx.fillRect(leftX, topY - FINE_PIXEL, headSize, headSize + FINE_PIXEL);
  if (shape.hat === "knit") {
    ctx.fillStyle = colors.knit;
    ctx.fillRect(leftX - FINE_PIXEL, topY - FINE_PIXEL, headSize + 2 * FINE_PIXEL, toFinePixel(headSize / 2) + FINE_PIXEL);
  } else if (shape.hat === "sun") {
    drawSunHat(colors, leftX, topY, headSize);
  } else if (person.hairStyle === "bun") {
    ctx.fillRect(centerX - FINE_PIXEL, topY - 2 * FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// Draws one person, with the feet at (footX, footY). direction is 1 when it walks to the right.
// Back parts first (the far arm and leg), then the body and head, then the near arm and leg.
function drawPerson(person, walk, colors, look, footX, footY, walkedMeters, direction) {
  const stepsPerMeter = getStepsPerMeter(footY);
  let height = ADULT_METERS * stepsPerMeter;
  let stepMeters = ADULT_STEP_METERS;
  let headShare = ADULT_HEAD_SHARE;
  if (person.isKid) {
    height = KID_METERS * stepsPerMeter;
    stepMeters = KID_STEP_METERS;
    headShare = KID_HEAD_SHARE;
  }
  stepMeters *= walk.stride;
  const headSize = toFinePixel(height * headShare);
  const bodyLength = toFinePixel(height * 0.32);
  const bodyWidth = toFinePixel(height * 0.17);
  const legLength = height - headSize - bodyLength;
  const armLength = height * 0.38;

  // The legs swing once for each step. The hips go up and down a little, so the feet stay on the ground.
  let legAngle = Math.sin((walkedMeters / stepMeters) * Math.PI) * LEG_SWING;
  if (look.isStanding) {
    legAngle = 0;
  }
  const armAngle = -legAngle * (ARM_SWING / LEG_SWING) * walk.armSwing;
  const hipX = toFinePixel(footX);
  const hipY = toFinePixel(footY - legLength * Math.cos(legAngle));
  const bodyTopY = hipY - bodyLength;
  const shoulderY = bodyTopY + FINE_PIXEL;

  // A kid that hops is 1 fine pixel up, feet and all, while its legs pass each other.
  ctx.save();
  if (walk.hops && Math.abs(legAngle) < LEG_SWING * 0.5) {
    ctx.translate(0, -FINE_PIXEL);
  }

  // The bag is in the near hand, or in the back hand when the near hand holds an umbrella.
  const shape = look.shape;
  const backHandHasBag = walk.hasBag && look.hasUmbrella;
  // Each limb: how much the clothes cover, the cloth and bare colors, and the color of the hand or the
  // foot (a mitten in winter, a shoe or a bare foot).
  const handColor = shape.hasMittens ? colors.knit : null;
  const footColor = shape.isBarefoot ? null : colors.shoes;
  const backArm = { coverShare: shape.sleeveShare, cloth: colors.sleeve, bare: colors.backSkin, end: handColor ?? colors.backSkin };
  const nearArm = { coverShare: shape.sleeveShare, cloth: colors.sleeve, bare: colors.bareArm, end: handColor ?? colors.skin };
  const backLeg = { coverShare: shape.legShare, cloth: colors.backLeg, bare: colors.backSkin, end: footColor ?? colors.backSkin };
  const nearLeg = { coverShare: shape.legShare, cloth: colors.legs, bare: colors.skin, end: footColor ?? colors.skin };
  drawArmForWalk(backArm, walk, hipX, shoulderY, armLength, -armAngle * direction, backHandHasBag ? colors.bag : null, stepsPerMeter);
  drawLeg(backLeg, hipX, hipY, footY, legLength, -legAngle * direction, direction);
  drawLeg(nearLeg, hipX, hipY, footY, legLength, legAngle * direction, direction);
  if (colors.skirt !== undefined) {
    drawSkirt(colors.skirt, hipX, hipY, height, bodyWidth, Math.abs(legAngle));
  }

  // The body. A jacket or a coat goes down over the hips. Swim trunks leave the top bare, with the
  // waistband at the hips.
  const bodyBottomY = hipY + toFinePixel(height * shape.belowHips);
  const bodyLeftX = hipX - toFinePixel(bodyWidth / 2);
  ctx.fillStyle = colors.top;
  if (shape.isBareTop) {
    ctx.fillStyle = colors.skin;
  }
  ctx.fillRect(bodyLeftX, bodyTopY, bodyWidth, bodyBottomY - bodyTopY);
  if (shape.isBareTop) {
    ctx.fillStyle = colors.legs;
    ctx.fillRect(bodyLeftX, hipY - FINE_PIXEL, bodyWidth, FINE_PIXEL);
  }
  if (shape.hasScarf) {
    drawScarf(colors.knit, bodyLeftX, bodyTopY, bodyWidth, direction);
  }

  drawHead(colors, shape.hat, person.hairStyle, hipX, bodyTopY, headSize, direction);
  if (look.breathShare !== null && look.breathShare < BREATH_SHOW_SHARE) {
    drawBreath(hipX + direction * (headSize / 2), bodyTopY - headSize / 2, look.breathShare / BREATH_SHOW_SHARE, direction);
  }

  if (look.hasUmbrella) {
    drawUmbrella(colors, hipX + direction * FINE_PIXEL * 2, bodyTopY - headSize, stepsPerMeter);
  } else {
    drawArmForWalk(nearArm, walk, hipX, shoulderY, armLength, armAngle * direction, walk.hasBag ? colors.bag : null, stepsPerMeter);
  }
  ctx.restore();
}

// A straight arm or leg from (fromX, fromY), at an angle from straight down. A positive angle points
// to the right. Returns the end, where the hand or the foot is.
function drawLimb(fromX, fromY, length, angle, thickness, color) {
  const toX = fromX + Math.sin(angle) * length;
  const toY = fromY + Math.cos(angle) * length;
  ctx.fillStyle = color;
  drawLine(fromX, fromY, toX, toY, thickness);
  return { x: toFinePixel(toX), y: toFinePixel(toY) };
}

// An arm or a leg (see drawPerson): bare, with the part from the shoulder or the hip covered by the
// clothes. Returns the end, where the hand or the foot is.
function drawCoveredLimb(limb, fromX, fromY, length, angle, thickness) {
  const end = drawLimb(fromX, fromY, length, angle, thickness, limb.bare);
  if (limb.coverShare > 0) {
    drawLimb(fromX, fromY, length * Math.min(1, limb.coverShare), angle, thickness, limb.cloth);
  }
  return end;
}

// An arm, with a hand at its end. Returns where the hand is.
function drawArm(arm, shoulderX, shoulderY, length, angle) {
  const hand = drawCoveredLimb(arm, shoulderX, shoulderY, length - FINE_PIXEL, angle, FINE_PIXEL);
  ctx.fillStyle = arm.end;
  ctx.fillRect(hand.x, hand.y + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  return hand;
}

// An arm for the way a person walks. With the hands in the pockets, the arm hangs still and ends
// at the hip, with no hand to see. bagColor puts a bag in this hand, or is null for none.
function drawArmForWalk(arm, walk, shoulderX, shoulderY, length, angle, bagColor, stepsPerMeter) {
  if (walk.handsInPockets) {
    // The sleeve covers the same length of the arm as when it swings.
    const pocketArm = { ...arm, coverShare: arm.coverShare / POCKET_ARM_SHARE };
    drawCoveredLimb(pocketArm, shoulderX, shoulderY, length * POCKET_ARM_SHARE, 0, FINE_PIXEL);
    return;
  }
  const hand = drawArm(arm, shoulderX, shoulderY, length, angle);
  if (bagColor !== null) {
    drawBag(bagColor, hand, stepsPerMeter);
  }
}

// A shopping bag that hangs from the hand: about 0.35 m wide and 0.3 m tall.
function drawBag(color, hand, stepsPerMeter) {
  const width = toFinePixel(0.35 * stepsPerMeter);
  const height = toFinePixel(0.3 * stepsPerMeter);
  ctx.fillStyle = color;
  ctx.fillRect(hand.x - toFinePixel(width / 2), hand.y + 2 * FINE_PIXEL, width, height);
}

// A leg: 1 step thick, with a shoe that points the way the person walks, or a bare foot.
function drawLeg(leg, hipX, hipY, footY, length, angle, direction) {
  // The leg is 1 step thick, and drawLine draws each point to the right and down from it.
  const legX = hipX - FINE_PIXEL;
  const foot = drawCoveredLimb(leg, legX, hipY, length - 1, angle, 1);
  ctx.fillStyle = leg.end;
  ctx.fillRect(foot.x + Math.min(0, direction) * FINE_PIXEL, footY - FINE_PIXEL, 1 + FINE_PIXEL, FINE_PIXEL);
}

// A scarf: a row around the neck, and its end hanging 3 fine pixels down the front of the chest.
function drawScarf(color, bodyLeftX, bodyTopY, bodyWidth, direction) {
  ctx.fillStyle = color;
  ctx.fillRect(bodyLeftX, bodyTopY, bodyWidth, FINE_PIXEL);
  let endX = bodyLeftX + FINE_PIXEL;
  if (direction > 0) {
    endX = bodyLeftX + bodyWidth - 2 * FINE_PIXEL;
  }
  ctx.fillRect(endX, bodyTopY + FINE_PIXEL, FINE_PIXEL, 3 * FINE_PIXEL);
}

// A skirt from the hips down to about the knees, a bit wider at the hem. It swings a little wider as
// the legs open in a step. legOpening is how far the legs are apart, as an angle.
function drawSkirt(color, hipX, hipY, height, bodyWidth, legOpening) {
  const length = toFinePixel(height * 0.2);
  const hemHalfWidth = toFinePixel(bodyWidth / 2 + FINE_PIXEL + legOpening * 2);
  const topHalfWidth = toFinePixel(bodyWidth / 2);
  ctx.fillStyle = color;
  const rowCount = Math.round(length / FINE_PIXEL);
  for (let row = 0; row < rowCount; row++) {
    const halfWidth = toFinePixel(topHalfWidth + ((hemHalfWidth - topHalfWidth) * row) / Math.max(1, rowCount - 1));
    ctx.fillRect(hipX - halfWidth, hipY - FINE_PIXEL + row * FINE_PIXEL, 2 * halfWidth, FINE_PIXEL);
  }
}

// The hair beyond a short cut: long hair down the back to the shoulders, a ponytail that hangs
// behind the head, or a bun on the back of the head. A hat covers a bun.
function drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction) {
  // The back of the head is on the left when the person walks to the right.
  let backX = leftX;
  let outsideX = leftX - FINE_PIXEL;
  if (direction < 0) {
    backX = leftX + size - FINE_PIXEL;
    outsideX = leftX + size;
  }
  ctx.fillStyle = colors.hair;
  if (hairStyle === "long") {
    ctx.fillRect(backX, topY, FINE_PIXEL, size + 1);
    ctx.fillRect(backX - direction * FINE_PIXEL, topY + FINE_PIXEL, FINE_PIXEL, size + FINE_PIXEL);
  } else if (hairStyle === "ponytail") {
    ctx.fillRect(outsideX, topY + FINE_PIXEL, FINE_PIXEL, size);
  } else if (hairStyle === "bun" && hat === null) {
    ctx.fillRect(outsideX, topY - FINE_PIXEL, FINE_PIXEL * 2, FINE_PIXEL * 2);
  }
}

// The head: a square of skin, with hair on top and at the back. hat is "knit" for a winter hat that
// covers the hair and the ears, "sun" for a straw hat (a crown of 2 fine pixels with a band, and a brim
// 2 fine pixels wider on each side, about 0.45 m), or null. hairStyle adds long hair, a ponytail or a
// bun (see drawHairStyle).
function drawHead(colors, hat, hairStyle, centerX, bottomY, size, direction) {
  const leftX = centerX - toFinePixel(size / 2);
  const topY = bottomY - size;
  ctx.fillStyle = colors.skin;
  ctx.fillRect(leftX, topY, size, size);

  let backX = leftX;
  if (direction < 0) {
    backX = leftX + size - FINE_PIXEL;
  }
  if (hat === "knit") {
    drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction);
    ctx.fillStyle = colors.knit;
    ctx.fillRect(leftX - FINE_PIXEL, topY - FINE_PIXEL, size + 2 * FINE_PIXEL, 2 * FINE_PIXEL);
    ctx.fillRect(backX, topY, FINE_PIXEL, size - FINE_PIXEL);
    return;
  }
  ctx.fillStyle = colors.hair;
  ctx.fillRect(leftX, topY - FINE_PIXEL, size, 2 * FINE_PIXEL);
  ctx.fillRect(backX, topY, FINE_PIXEL, size - FINE_PIXEL);
  drawHairStyle(colors, hat, hairStyle, leftX, topY, size, direction);
  if (hat === "sun") {
    drawSunHat(colors, leftX, topY, size);
  }
}

// A straw hat on a head of this size at (leftX, topY): a crown of 2 fine pixels with a band, and a
// brim 2 fine pixels wider on each side.
function drawSunHat(colors, leftX, topY, size) {
  ctx.fillStyle = colors.straw;
  ctx.fillRect(leftX, topY - 2 * FINE_PIXEL, size, FINE_PIXEL);
  ctx.fillRect(leftX - 2 * FINE_PIXEL, topY, size + 4 * FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.hatBand;
  ctx.fillRect(leftX, topY - FINE_PIXEL, size, FINE_PIXEL);
}

// An umbrella over the head: a dome about 1 m wide, with a darker rim and a thin handle down to the hand.
// The hair and the hat reach 1 fine pixel above the head, and the rim is 1 fine pixel above them.
function drawUmbrella(colors, handleX, headTopY, stepsPerMeter) {
  const halfWidth = toFinePixel(0.5 * stepsPerMeter);
  const domeHeight = toFinePixel(0.22 * stepsPerMeter);
  const rimY = headTopY - FINE_PIXEL * 3;
  ctx.fillStyle = colors.umbrella;
  for (let dy = 0; dy < domeHeight; dy += FINE_PIXEL) {
    const share = 1 - dy / domeHeight;
    const rowHalfWidth = toFinePixel(halfWidth * Math.sqrt(1 - share * share * 0.8));
    ctx.fillRect(handleX - rowHalfWidth, rimY - domeHeight + dy, rowHalfWidth * 2, FINE_PIXEL);
  }
  ctx.fillStyle = colors.umbrellaShade;
  ctx.fillRect(handleX - halfWidth, rimY, halfWidth * 2, FINE_PIXEL);
  ctx.fillRect(handleX, rimY, FINE_PIXEL, headTopY + toFinePixel(0.75 * stepsPerMeter) - rimY);
}

// The parts of a season that stand in front of the path, like the big trees at the edges, are drawn
// again over the people, from the top of a person's head down. So the people walk behind them.
// The parts that do not move come from a small cache, named after the season, so the edit mode draws
// it again after a drag. The parts that move are drawn again in every frame, only in that strip.
export function drawPartsInFrontOfPeople(season, models, colors, time, sky) {
  const nearModels = models.filter((model) => {
    const box = getModelBox(model);
    if (model.layer === "front" && !model.isFlat && isShownAtPlace(model) && box.top + box.height > WALK_Y) {
      return true;
    }
    return false;
  });
  if (nearModels.length === 0) {
    return;
  }
  const stripTopY = Math.floor(WALK_Y - ADULT_METERS * getStepsPerMeter(WALK_Y) - 2);
  const strip = { x: -SCENE_MARGIN, y: stripTopY, width: WIDTH + 2 * SCENE_MARGIN, height: HEIGHT - stripTopY };
  const stillParts = getCachedCanvas(season + "-near", colors, () => drawModels(nearModels, colors, "front"), strip);
  ctx.drawImage(stillParts, strip.x, strip.y, strip.width, strip.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(strip.x, strip.y, strip.width, strip.height);
  ctx.clip();
  drawModelsEachFrame(nearModels, colors, time, sky, "front");
  ctx.restore();
}

// A dog on a leash, seen from the side: about 0.6 m long and 0.45 m tall at its back, with 4 legs that
// swing, a wagging tail, and a leash up to the owner's hand. x is the middle of the dog, ownerX the
// owner's feet. direction is 1 when they walk to the right.
function drawDogOnLeash(colors, x, ownerX, walkedMeters, direction) {
  const stepsPerMeter = getStepsPerMeter(WALK_Y);
  const legLength = toFinePixel(0.25 * stepsPerMeter);
  const bodyLength = toFinePixel(0.6 * stepsPerMeter);
  const bodyHeight = toFinePixel(0.2 * stepsPerMeter);
  const headSize = toFinePixel(0.2 * stepsPerMeter);
  const bodyLeftX = toFinePixel(x - bodyLength / 2);
  const bodyRightX = bodyLeftX + bodyLength;
  const bodyTopY = WALK_Y - legLength - bodyHeight;
  const swing = Math.sin((walkedMeters / DOG_STEP_METERS) * Math.PI) * 0.5;

  // 2 pairs of legs, at the back and the front. The 2 legs of a pair swing the other way.
  [bodyLeftX + FINE_PIXEL, bodyRightX - FINE_PIXEL * 2].forEach((legX) => {
    drawLimb(legX, bodyTopY + bodyHeight, legLength - FINE_PIXEL, swing, FINE_PIXEL, colors.dark);
    drawLimb(legX, bodyTopY + bodyHeight, legLength - FINE_PIXEL, -swing, FINE_PIXEL, colors.fur);
  });
  ctx.fillStyle = colors.fur;
  ctx.fillRect(bodyLeftX, bodyTopY, bodyLength, bodyHeight);

  // The head sits up at the front, with a dark ear at the back of it and a dark nose in front.
  let headX = bodyRightX - FINE_PIXEL;
  let tailX = bodyLeftX;
  let earX = headX;
  let noseX = headX + headSize;
  if (direction < 0) {
    headX = bodyLeftX - headSize + FINE_PIXEL;
    tailX = bodyRightX - FINE_PIXEL;
    earX = headX + headSize - FINE_PIXEL;
    noseX = headX - FINE_PIXEL;
  }
  const headY = bodyTopY - headSize + FINE_PIXEL;
  ctx.fillRect(headX, headY, headSize, headSize);
  ctx.fillStyle = colors.dark;
  ctx.fillRect(earX, headY, FINE_PIXEL, 2 * FINE_PIXEL);
  ctx.fillRect(noseX, headY + headSize - 2 * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);

  // The tail goes up and back, and wags up and down.
  const wag = Math.sin(walkedMeters * 9) * 0.5;
  ctx.fillStyle = colors.fur;
  drawLine(tailX, bodyTopY, tailX - direction, bodyTopY - 1.5 + wag, FINE_PIXEL);

  // The leash, from the collar to the owner's hand, at the height of the hand.
  const collarX = headX + headSize / 2;
  const handX = ownerX - direction * FINE_PIXEL * 2;
  const handY = WALK_Y - toFinePixel(0.85 * stepsPerMeter);
  ctx.fillStyle = colors.leash;
  drawLine(collarX, headY + headSize, handX, handY, FINE_PIXEL);
}

// A small white cloud of breath in front of the mouth. share goes from 0 (just out) to 1 (gone): the
// cloud drifts forward and up, grows a little and fades.
function drawBreath(mouthX, mouthY, share, direction) {
  const x = toFinePixel(mouthX + direction * (FINE_PIXEL + share * 1.5));
  const y = toFinePixel(mouthY - share);
  const size = FINE_PIXEL + toFinePixel(share * 1.5);
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.6 * (1 - share);
  ctx.fillRect(x, y, size, size);
  ctx.globalAlpha = 1;
}
