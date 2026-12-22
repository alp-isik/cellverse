// People who walk across the front of each season: 5 adults and 3 kids, in small groups, and a dog.
// They are our own little characters, seen from the side, drawn in code at their real size (see
// sizes.js). Their legs and arms swing as they walk.
// They dress for the season and the weather (see clothes.js). In the rain they carry umbrellas. At
// night fewer people walk, late at night no one, and in a storm everyone stays home. The older couple
// now and then sits on the bench in the middle of a scene. Where there is no bench, it strolls on slower.
// Who walks when, and where: walkers.js.

import { getCurrentHour, getPageTime } from "../../core/time.js";
import {
  FINE_PIXEL,
  SCENE_MARGIN,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  getCachedCanvas,
} from "../drawing/canvas.js";
import { mixColors, tintColors } from "../drawing/colors.js";
import { drawModels, drawModelsEachFrame, isShownAtPlace } from "../drawing/models.js";
import { getStepsPerMeter } from "../drawing/sizes.js";
import { BENCH_BOX, BENCH_GROUND_Y, BENCH_SCENES } from "../land/bench.js";
import { getClothesKind, getOutfit } from "./clothes.js";
import { drawDogOnLeash } from "./dog.js";
import { ADULT_METERS, drawPerson, drawSeatedPerson } from "./person-figure.js";
import {
  BEHIND_BENCH_Y,
  GROUPS,
  WALK_Y,
  getFootY,
  getGroupsOut,
  getWalkClock,
  getWalkerX,
} from "./walkers.js";
import { isNight } from "../sky/sky-colors.js";
import {
  SHADOW_COLOR,
  getCloudShadeAt,
  shadeModelsInCloudShadows,
} from "../weather/cloud-shadows.js";
import { getShownTemperature, getWeatherLook } from "../weather/weather.js";
import { isTooStormyToBeOut } from "../weather/wind.js";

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

const SHOE_COLOR = "#2a2422";
// A paper shopping bag.
const BAG_COLOR = "#c8a26a";
// Below this temperature in degrees C, the breath shows as a small white cloud.
const BREATH_TEMPERATURE = 3;
// Each person breathes out once in this many seconds, see drawBreath in person-figure.js.
const BREATH_SECONDS = 3;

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
  // The couple stops only at a bench, and not in the snow: else it strolls on (see walkers.js).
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
    drawWalkerOfScene(walker, time, sky, {
      clothesKind,
      isDark,
      isCold,
      hasUmbrellas,
      canSit,
      shiftX,
    });

  offPath.forEach(drawWalker);
  if (groupsOut.includes(DOG.group)) {
    const group = GROUPS[DOG.group];
    const dogX = getWalkerX(DOG.group, DOG.gap, time, canSit) + shiftX;
    const tintedDogColors = tintColors(
      { fur: DOG.fur, dark: DOG.dark, leash: DOG.leash },
      sky.colors.tint,
      sky.colors.tintAmount,
    );
    const dogColors = getShadedColors(tintedDogColors, dogX, WALK_Y, sky, time);
    const ownerX = getWalkerX(DOG.group, 0, time, canSit) + shiftX;
    drawDogOnLeash(dogColors, dogX, ownerX, time * group.speed, group.direction);
  }
  onPath.forEach(drawWalker);
}

// The colors of a person or an animal that stands at (x, footY). In a cloud shadow, they are shaded like
// the ground under them.
function getShadedColors(colors, x, footY, sky, time) {
  const shade = getCloudShadeAt(x, footY, sky, time);
  if (shade === 0) {
    return colors;
  }
  return tintColors(colors, SHADOW_COLOR, shade);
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
  const tintedColors = tintColors(dayColors, sky.colors.tint, sky.colors.tintAmount);
  const colors = getShadedColors(tintedColors, x, footY, sky, time);
  // Where the person is in its breath, from 0 to 1. Each one breathes at its own moment.
  let breathShare = null;
  if (scene.isCold) {
    breathShare = ((time + i * 0.9) % BREATH_SECONDS) / BREATH_SECONDS;
  }
  const look = {
    shape: outfit.shape,
    hasUmbrella: scene.hasUmbrellas,
    breathShare,
    isStanding: clock.isStopped,
  };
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
  ctx.rect(-SCENE_MARGIN, 0, WIDTH + 2 * SCENE_MARGIN, WORLD_HEIGHT);
  ctx.rect(
    BENCH_BOX.left + shiftX,
    BENCH_BOX.top - FINE_PIXEL,
    BENCH_BOX.width,
    BENCH_GROUND_Y - BENCH_BOX.top + FINE_PIXEL,
  );
  ctx.clip("evenodd");
}

// The parts of a scene that stand in front of the path, like the big trees at the edges, are drawn
// again over the people, from the top of a person's head down. So the people walk behind them.
// The parts that do not move come from a small cache, named after the scene. The parts that move
// are drawn again in every frame, only in that strip, and so is the cloud shade on them.
export function drawPartsInFrontOfPeople(sceneName, models, colors, time, sky) {
  const nearModels = models.filter((model) => {
    const box = model.box;
    if (
      model.layer === "front" &&
      !model.isFlat &&
      isShownAtPlace(model) &&
      box.top + box.height > WALK_Y
    ) {
      return true;
    }
    return false;
  });
  if (nearModels.length === 0) {
    return;
  }
  const stripTopY = Math.floor(WALK_Y - ADULT_METERS * getStepsPerMeter(WALK_Y) - 2);
  const strip = {
    x: -SCENE_MARGIN,
    y: stripTopY,
    width: WIDTH + 2 * SCENE_MARGIN,
    height: WORLD_HEIGHT - stripTopY,
  };
  const stillParts = getCachedCanvas(
    sceneName + "-near",
    colors,
    (dayColors) => drawModels(nearModels, dayColors, "front"),
    strip,
  );
  ctx.drawImage(stillParts, strip.x, strip.y, strip.width, strip.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(strip.x, strip.y, strip.width, strip.height);
  ctx.clip();
  drawModelsEachFrame(nearModels, colors, time, sky, "front");
  shadeModelsInCloudShadows(sceneName, nearModels, colors, time, sky);
  ctx.restore();
}
