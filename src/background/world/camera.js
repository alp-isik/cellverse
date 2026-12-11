// The camera: the four seasons stand side by side in one world, with a join between each two of them
// (see joins.js). The camera shows one part of the world. When the season changes, it slides to the
// new season, the short way around. In tour mode it glides around on its own: ?tour=slow or
// ?tour=fast in the address (?tour alone is slow). ?tour=paused stops the tour where it is.
// A visitor who asked the system for less motion (prefers-reduced-motion) gets jumps, not slides: the
// camera jumps to a new season, and the tour jumps from scene to scene. A tour from the address then
// waits, paused, until the visitor starts it. world-view.js draws what the camera shows.
// After a zoom from the Globe view, the scene opens with the camera tilted up at the sky, and the
// camera sinks down to the normal view (startCameraSink). Less motion has no sink.

import { getTestValue, setTestValue } from "../../core/test-values.js";
import { prefersLessMotion } from "../../core/motion.js";
import { easeInOut, wrap } from "../drawing/math.js";
import { getPlaceSceneRing, getSeason } from "./season.js";
import { SCENES } from "./scenes.js";
import { getSceneRing, setSceneRing } from "./layout.js";

const SLIDE_SECONDS_PER_SEASON = 2.5;
// How long the tour takes from one season to the next, for each tour speed.
const TOUR_SECONDS_PER_SEASON = { slow: 20, fast: 5 };
// The sink after a zoom from the globe starts this many grid steps above the normal view (the
// horizon at y 160 in place of y 100), and ends in this many seconds.
const SINK_START_STEPS = 60;
const SINK_SECONDS = 1;

// position counts seasons from the start of the season ring (see layout.js): with all 4 seasons, 0 shows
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
  tourSecondsPerSeason: 0,
  // False until the first frame has set the season ring.
  hasRing: false,
  // The sink after a zoom from the globe: true until the next frame of the scene starts it, then the
  // time it started, in real seconds (null: no sink).
  isSinkWaiting: false,
  sinkStartTime: null,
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

// Runs once when the page starts (see main.js).
export function pauseTourFromAddress() {
  if (prefersLessMotion() && isTourMode() && getTourSpeed() !== "paused") {
    setTestValue("tour", "paused");
  }
}

// A paused tour has no seconds per season, so the camera stands still. For a visitor who asked for less
// motion, a tour jumps (see updateCamera), so the camera stands still between the jumps.
export function isCameraMoving() {
  const isGliding = camera.isTouring && camera.tourSecondsPerSeason > 0 && !prefersLessMotion();
  const isSinking = camera.isSinkWaiting || camera.sinkStartTime !== null;
  if (isGliding || isSinking || camera.slideSeconds > 0) {
    return true;
  }
  return false;
}

// Tilts the camera up at the sky, so the next frame of the scene starts the sink down to the normal
// view (see zoomGlobeTo in globe.js). The sink starts on that frame, not now, because the first frame
// of a new place can take long. With less motion there is no sink.
export function startCameraSink() {
  if (prefersLessMotion()) {
    return;
  }
  camera.isSinkWaiting = true;
  camera.sinkStartTime = null;
}

// How many grid steps the camera stands above the normal view, this many seconds into the sink. It
// sinks fast at first and slow at the end (an ease out), and ends at 0.
export function getSinkSteps(secondsIntoSink) {
  const share = Math.min(1, Math.max(0, secondsIntoSink / SINK_SECONDS));
  return SINK_START_STEPS * (1 - share) ** 2;
}

// Moves the sink for this frame and returns how many grid steps the camera stands above the normal
// view: 0 with no sink. time is the real seconds, like in updateCamera.
export function updateCameraSink(time) {
  if (camera.isSinkWaiting) {
    camera.isSinkWaiting = false;
    camera.sinkStartTime = time;
  }
  if (camera.sinkStartTime === null) {
    return 0;
  }
  const steps = getSinkSteps(time - camera.sinkStartTime);
  if (steps === 0) {
    camera.sinkStartTime = null;
  }
  return steps;
}

// The place in the scene ring for any index. The world goes around, so with 4 seasons -1 and 3 are
// both spring (3).
export function getRingIndex(index) {
  return wrap(index, getSceneRing().length);
}

// The name of the scene at any index, a key of SCENES (see scenes.js).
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

// Where the camera rests for the season: the scene from ?scene= (the panel's dots set it) when it is a
// scene of the season in the ring, or else the first scene of the season. Its other scenes show in the tour.
function getRestIndex(ring, season) {
  const pickedScene = getTestValue("scene");
  const pickedIndex = ring.indexOf(pickedScene);
  if (pickedIndex !== -1 && SCENES[pickedScene].season === season) {
    return pickedIndex;
  }
  return ring.findIndex((sceneName) => SCENES[sceneName].season === season);
}

// The position closest to fromPosition that shows the season, so the camera takes the short way.
// When both ways are as long, it goes right.
function getClosestPosition(fromPosition, seasonIndex) {
  const length = getSceneRing().length;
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
  if (prefersLessMotion()) {
    camera.position = seasonIndex;
    camera.slideSeconds = 0;
    return;
  }
  camera.slideFrom = camera.position;
  camera.slideTo = getClosestPosition(camera.position, seasonIndex);
  camera.slideStartTime = time;
  camera.slideSeconds = Math.abs(camera.slideTo - camera.slideFrom) * SLIDE_SECONDS_PER_SEASON;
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
  const seasonIndex = getRestIndex(ring, season);
  if (camera.position === null) {
    camera.position = seasonIndex;
    camera.targetIndex = seasonIndex;
  }

  // A paused tour keeps the camera where it is. It still counts as a tour, so Off slides back.
  if (getTourSpeed() === "paused") {
    camera.isTouring = true;
    camera.tourSecondsPerSeason = 0;
    return camera.position;
  }
  if (isTourMode()) {
    const secondsPerSeason = TOUR_SECONDS_PER_SEASON[getTourSpeed()];
    // A new tour, or a new tour speed, glides on from where the camera is now, so it does not jump.
    if (!camera.isTouring || camera.tourSecondsPerSeason !== secondsPerSeason) {
      camera.isTouring = true;
      camera.tourStartPosition = camera.position;
      camera.tourStartTime = time;
      camera.tourSecondsPerSeason = secondsPerSeason;
    }
    const glide = (time - camera.tourStartTime) / secondsPerSeason;
    if (prefersLessMotion()) {
      camera.position = (Math.round(camera.tourStartPosition) + Math.floor(glide)) % ring.length;
    } else {
      camera.position = (camera.tourStartPosition + glide) % ring.length;
    }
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
      camera.position = getRingIndex(camera.slideTo);
      camera.slideSeconds = 0;
    } else {
      camera.position =
        camera.slideFrom + (camera.slideTo - camera.slideFrom) * easeInOut(progress);
    }
  }
  return camera.position;
}
