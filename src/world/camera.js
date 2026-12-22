// The camera: the four seasons stand side by side in one world, with a join between each two of them
// (see joins.js). The camera shows one part of the world. When the season changes, it slides to the
// new season, the short way around. In tour mode it glides around on its own: ?tour=slow or
// ?tour=fast in the address (?tour alone is slow). ?tour=paused stops the tour where it is.
// A painted scene has no join (see src/painted/): the camera stands still, and the next scene comes over the picture
// pixel by pixel. So with a painted scene in the world, the tour goes in steps, and only two drawn scenes next to each
// other still slide.
// A visitor who asked the system for less motion (prefers-reduced-motion) gets jumps, not slides: the
// camera jumps to a new season, and the tour jumps from scene to scene. A tour from the address then
// waits, paused, until the visitor starts it. world-view.js draws what the camera shows. The tilt up
// at the sky on the way between the Globe view and the scene is in globe/globe-transition.js.

import { getTestValue, setTestValue } from "../core/test-values.js";
import { prefersLessMotion } from "../core/device.js";
import { easeInOut, wrap } from "../core/math.js";
import { getPlaceSceneRing, getSeason } from "./season.js";
import { SCENES } from "./scenes/scene-table.js";
import { isPaintedScene } from "../painted/painted-scenes.js";
import { getSceneRing, setSceneRing } from "./layout.js";

const SLIDE_SECONDS_PER_SCENE = 2.5;
// How long the tour takes from one scene to the next, for each tour speed.
const TOUR_SECONDS_PER_SCENE = { slow: 20, fast: 5 };

// position counts the scenes from the start of the scene ring (see layout.js): with all 4 seasons, 0 shows
// summer, 1 shows autumn, and 0.5 is half way, in the join between them. During a slide it can go
// below 0 or past 3, because the world goes around: -1 and 3 both show spring.
export const camera = {
  position: null,
  targetIndex: 0,
  slideFrom: 0,
  slideTo: 0,
  slideStartTime: 0,
  slideSeconds: 0,
  isTouring: false,
  tourStartPosition: 0,
  tourStartTime: 0,
  tourSecondsPerScene: 0,
  // False until the first frame has set the scene ring.
  hasRing: false,
};

// Returns the tour speed from the address: "slow", "fast", "paused", or null when there is no tour.
export function getTourSpeed() {
  const tourValue = getTestValue("tour");
  if (tourValue === null) {
    return null;
  }
  if (tourValue === "fast" || tourValue === "paused") {
    return tourValue;
  }
  return "slow";
}

export function isTourMode() {
  if (getTourSpeed() !== null) {
    return true;
  }
  return false;
}

// Runs once when the page starts (see frame-loop.js).
export function pauseTourFromAddress() {
  if (prefersLessMotion() && isTourMode() && getTourSpeed() !== "paused") {
    setTestValue("tour", "paused");
  }
}

// A paused tour has no seconds per scene, so the camera stands still. For a visitor who asked for less
// motion, a tour jumps (see updateCamera), so the camera stands still between the jumps.
export function isCameraMoving() {
  const isGliding =
    camera.isTouring && camera.tourSecondsPerScene > 0 && isGlidingTour(getSceneRing());
  if (isGliding || camera.slideSeconds > 0) {
    return true;
  }
  return false;
}

// True when the tour glides through this world without a stop. Else it goes in steps, from scene to scene.
function isGlidingTour(ring) {
  if (prefersLessMotion() || ring.some(isPaintedScene)) {
    return false;
  }
  return true;
}

// The place in the scene ring for any index. The world goes around, so with 4 seasons -1 and 3 are
// both spring (3).
export function getRingIndex(index) {
  return wrap(index, getSceneRing().length);
}

// The name of the scene at any index, a key of SCENES (see scene-table.js).
export function getSceneAt(index) {
  return getSceneRing()[getRingIndex(index)];
}

// The name of the scene the camera is closest to, or null before the first frame. During the tour it
// changes as the scenes pass (the dots of the panel follow it, see world-tab.js).
export function getSceneInView() {
  if (camera.position === null) {
    return null;
  }
  return getSceneAt(Math.round(camera.position));
}

// The season the camera shows: in a tour the season of the scene in view, else the season of the
// date, the one the camera rests on or slides to.
export function getSeasonInView(now) {
  const sceneInView = getSceneInView();
  if (isTourMode() && sceneInView !== null) {
    return SCENES[sceneInView].season;
  }
  return getSeason(now);
}

// The season of the scene closest to the camera, also during a slide, so a part of the sky that
// belongs to a season (the kind of birds) changes when the camera passes into it. Before the first
// frame, the season of the date.
export function getSeasonNearCamera(now) {
  const sceneInView = getSceneInView();
  if (sceneInView === null) {
    return getSeason(now);
  }
  return SCENES[sceneInView].season;
}

// How much of the view a season fills now, from 0 to 1: 1 while the camera rests on a scene of the
// season, 0.5 in the middle of a join next to it, and 0 further away. The northern lights of winter
// fade with it, in step with the ground, during a slide and in the tour. Before the first frame, 1 for
// the season of the date.
export function getSeasonShareInView(season, now) {
  if (camera.position === null) {
    return getSeason(now) === season ? 1 : 0;
  }
  const ring = getSceneRing();
  let share = 0;
  ring.forEach((sceneName, index) => {
    if (SCENES[sceneName].season !== season) {
      return;
    }
    // The distance from the camera to the scene, the short way around the ring.
    const distance = Math.abs(
      wrap(camera.position - index + ring.length / 2, ring.length) - ring.length / 2,
    );
    share += Math.max(0, 1 - distance);
  });
  return Math.min(1, share);
}

// Where the camera rests for the season: the scene from ?scene= (the panel's dots set it) when it is
// a scene of the season in the ring, or else the first scene of the season. Its other scenes show in
// the tour.
function getRestIndex(ring, season) {
  const pickedScene = getTestValue("scene");
  const pickedIndex = ring.indexOf(pickedScene);
  if (pickedIndex !== -1 && SCENES[pickedScene].season === season) {
    return pickedIndex;
  }
  return ring.findIndex((sceneName) => SCENES[sceneName].season === season);
}

// The scene the camera rests on when the clock shows a season at the shown place, before the camera is there.
export function getSceneOfSeason(season) {
  const ring = getPlaceSceneRing(season);
  return ring[getRestIndex(ring, season)];
}

// The position closest to fromPosition that shows the season, so the camera takes the short way.
// When both ways are as long, it goes right.
function getClosestPosition(fromPosition, sceneIndex) {
  const length = getSceneRing().length;
  let position = sceneIndex;
  while (position <= fromPosition - length / 2) {
    position += length;
  }
  while (position > fromPosition + length / 2) {
    position -= length;
  }
  return position;
}

// True when a painted scene is on the way between 2 positions, or at one of its ends.
function isPaintedOnTheWay(fromPosition, toPosition) {
  const first = Math.floor(Math.min(fromPosition, toPosition));
  const last = Math.ceil(Math.max(fromPosition, toPosition));
  for (let index = first; index <= last; index++) {
    if (isPaintedScene(getSceneAt(index))) {
      return true;
    }
  }
  return false;
}

function startSlide(sceneIndex, time) {
  camera.targetIndex = sceneIndex;
  camera.slideTo = getClosestPosition(camera.position, sceneIndex);
  if (prefersLessMotion() || isPaintedOnTheWay(camera.position, camera.slideTo)) {
    camera.position = sceneIndex;
    camera.slideSeconds = 0;
    return;
  }
  camera.slideFrom = camera.position;
  camera.slideStartTime = time;
  camera.slideSeconds = Math.abs(camera.slideTo - camera.slideFrom) * SLIDE_SECONDS_PER_SCENE;
}

// Moves the camera for this frame and returns its position. season is the season the clock shows.
export function updateCamera(season, time) {
  // A new place can have other seasons. Then a position means another season, so the camera starts
  // again on the shown season, and a tour starts again from there. On the first frame the camera has
  // not moved yet, so its position stays (the screenshot tool sets it before).
  const ring = getPlaceSceneRing(season);
  if (ring.join(" ") !== getSceneRing().join(" ")) {
    setSceneRing(ring);
    if (camera.hasRing) {
      camera.position = null;
      camera.isTouring = false;
      camera.slideSeconds = 0;
    }
  }
  camera.hasRing = true;
  // A world of one scene, like winter all year in inner Antarctica, has no join, so the camera stays on
  // it, also in a tour. A place with summer all year has more than one summer scene (see season.js).
  if (ring.length === 1) {
    camera.position = 0;
    camera.slideSeconds = 0;
    return camera.position;
  }
  const sceneIndex = getRestIndex(ring, season);
  if (camera.position === null) {
    camera.position = sceneIndex;
    camera.targetIndex = sceneIndex;
  }

  // A paused tour keeps the camera where it is. It still counts as a tour, so Off slides back.
  if (getTourSpeed() === "paused") {
    camera.isTouring = true;
    camera.tourSecondsPerScene = 0;
    return camera.position;
  }
  if (isTourMode()) {
    const secondsPerScene = TOUR_SECONDS_PER_SCENE[getTourSpeed()];
    // A new tour, or a new tour speed, glides on from where the camera is now, so it does not jump.
    if (!camera.isTouring || camera.tourSecondsPerScene !== secondsPerScene) {
      camera.isTouring = true;
      camera.tourStartPosition = camera.position;
      camera.tourStartTime = time;
      camera.tourSecondsPerScene = secondsPerScene;
    }
    const glide = (time - camera.tourStartTime) / secondsPerScene;
    if (isGlidingTour(ring)) {
      camera.position = (camera.tourStartPosition + glide) % ring.length;
      return camera.position;
    }
    const stepIndex = (Math.round(camera.tourStartPosition) + Math.floor(glide)) % ring.length;
    if (stepIndex !== camera.targetIndex || !Number.isInteger(camera.tourStartPosition)) {
      camera.tourStartPosition = Math.round(camera.tourStartPosition);
      startSlide(stepIndex, time);
    }
    return moveSlide(time);
  }

  // The season changed, or the tour just ended: slide to the season.
  if (camera.isTouring || sceneIndex !== camera.targetIndex) {
    camera.isTouring = false;
    startSlide(sceneIndex, time);
  }

  return moveSlide(time);
}

// Moves the camera on in the slide that runs, and gives its position.
function moveSlide(time) {
  if (camera.slideSeconds > 0) {
    const progress = (time - camera.slideStartTime) / camera.slideSeconds;
    if (progress >= 1) {
      camera.position = getRingIndex(camera.slideTo);
      camera.slideSeconds = 0;
    } else {
      camera.position =
        camera.slideFrom + (camera.slideTo - camera.slideFrom) * easeInOut(progress);
    }
  }
  return camera.position;
}
